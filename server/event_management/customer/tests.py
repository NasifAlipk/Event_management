import json
from unittest.mock import patch

from django.test import RequestFactory, TestCase
from rest_framework.test import APIClient, APIRequestFactory
from rest_framework_simplejwt.tokens import RefreshToken

from accounts.authentication import AccountBlockedAuthenticationFailed, CookieJWTAuthentication
from accounts.models import User
from accounts.views import AdminLoginView, GoogleLoginView, LoginView, RefreshView


class CustomerManagementApiTests(TestCase):
    def setUp(self):
        self.admin = User.objects.create_user(
            username='customer-admin', password='AdminPass123!', email='admin@example.com', role=User.Role.ADMIN,
        )
        self.active_customer = User.objects.create_user(
            username='active-customer', password='CustomerPass123!', email='active@example.com',
        )
        self.blocked_customer = User.objects.create_user(
            username='blocked-customer', password='CustomerPass123!', email='blocked@example.com',
            customer_status=User.CustomerStatus.BLOCKED,
        )
        self.organizer = User.objects.create_user(
            username='customer-organizer', password='OrganizerPass123!', email='organizer@example.com', role=User.Role.ORGANIZER,
        )
        self.client = APIClient()

    def test_customer_list_and_stats_are_admin_only_and_only_count_users(self):
        self.client.force_authenticate(self.admin)
        response = self.client.get('/api/customer/customers/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['statistics'], {
            'total_customers': 2,
            'active_customers': 1,
            'blocked_customers': 1,
        })
        self.assertEqual({row['account_status'] for row in response.data['customers']}, {'ACTIVE', 'BLOCKED'})

        self.client.force_authenticate(self.organizer)
        self.assertEqual(self.client.get('/api/customer/customers/').status_code, 403)

        self.client.force_authenticate(self.active_customer)
        self.assertEqual(self.client.get('/api/customer/customers/stats/').status_code, 403)

    def test_admin_can_block_and_unblock_only_customer_accounts(self):
        self.client.force_authenticate(self.admin)
        blocked = self.client.post(f'/api/customer/customers/{self.active_customer.pk}/block/')
        self.assertEqual(blocked.status_code, 200)
        self.assertEqual(blocked.data['customer']['account_status'], 'BLOCKED')
        self.assertEqual(blocked.data['statistics']['blocked_customers'], 2)

        unblocked = self.client.post(f'/api/customer/customers/{self.active_customer.pk}/unblock/')
        self.assertEqual(unblocked.status_code, 200)
        self.assertEqual(unblocked.data['customer']['account_status'], 'ACTIVE')
        self.assertEqual(unblocked.data['statistics']['blocked_customers'], 1)

        admin_target = self.client.post(f'/api/customer/customers/{self.admin.pk}/block/')
        self.assertEqual(admin_target.status_code, 404)

    def test_blocked_user_access_token_is_rejected_after_blocking(self):
        refresh = RefreshToken.for_user(self.active_customer)
        self.active_customer.customer_status = User.CustomerStatus.BLOCKED
        self.active_customer.save(update_fields=('customer_status',))

        request = APIRequestFactory().get('/api/auth/me/')
        request.COOKIES['access_token'] = str(refresh.access_token)
        with self.assertRaises(AccountBlockedAuthenticationFailed):
            CookieJWTAuthentication().authenticate(request)

    def test_blocked_password_and_google_login_and_token_refresh_are_rejected(self):
        self.blocked_customer.set_password('CustomerPass123!')
        self.blocked_customer.save(update_fields=('password',))
        factory = RequestFactory()

        login_request = factory.post(
            '/api/auth/login/',
            data=json.dumps({'username': self.blocked_customer.username, 'password': 'CustomerPass123!'}),
            content_type='application/json',
        )
        login_response = LoginView.as_view()(login_request)
        self.assertEqual(login_response.status_code, 400)
        login_code = login_response.data['code']
        self.assertEqual(login_code[0] if isinstance(login_code, list) else login_code, 'account_blocked')

        refresh = RefreshToken.for_user(self.blocked_customer)
        refresh_request = factory.post('/api/auth/refresh/')
        refresh_request.COOKIES['refresh_token'] = str(refresh)
        refresh_response = RefreshView.as_view()(refresh_request)
        self.assertEqual(refresh_response.status_code, 401)
        self.assertEqual(refresh_response.data['code'], 'account_blocked')

        with patch('accounts.views.firebase_admin._apps', {'already-initialized': object()}), patch(
            'accounts.views.firebase_auth.verify_id_token',
            return_value={'email': self.blocked_customer.email},
        ):
            google_request = factory.post(
                '/api/auth/google/',
                data=json.dumps({'id_token': 'test-token'}),
                content_type='application/json',
            )
            google_response = GoogleLoginView.as_view()(google_request)
        self.assertEqual(google_response.status_code, 403)
        self.assertEqual(google_response.data['code'], 'account_blocked')

    def test_active_customers_and_organizers_keep_password_login(self):
        factory = RequestFactory()
        for user in (self.active_customer, self.organizer):
            user.set_password('CustomerPass123!')
            user.save(update_fields=('password',))
            request = factory.post(
                '/api/auth/login/',
                data=json.dumps({'username': user.username, 'password': 'CustomerPass123!'}),
                content_type='application/json',
            )
            response = LoginView.as_view()(request)
            self.assertEqual(response.status_code, 200)

    def test_admin_login_returns_jwt_cookies_and_rejects_non_admin(self):
        factory = RequestFactory()
        self.admin.set_password('AdminPass123!')
        self.admin.save(update_fields=('password',))

        request = factory.post(
            '/api/auth/admin/login/',
            data=json.dumps({'username': self.admin.username, 'password': 'AdminPass123!'}),
            content_type='application/json',
        )
        response = AdminLoginView.as_view()(request)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['user']['role'], User.Role.ADMIN)
        self.assertTrue(response.cookies['access_token']['httponly'])
        self.assertTrue(response.cookies['refresh_token']['httponly'])

        request = factory.post(
            '/api/auth/admin/login/',
            data=json.dumps({'username': self.active_customer.username, 'password': 'CustomerPass123!'}),
            content_type='application/json',
        )
        denied_response = AdminLoginView.as_view()(request)
        self.assertEqual(denied_response.status_code, 400)
