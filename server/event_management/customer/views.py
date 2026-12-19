from django.core.paginator import Paginator
from django.db.models import Count, Q
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import User
from accounts.permissions import IsAdministrator

from .serializers import CustomerSerializer


class CustomerManagementPermission:
    permission_classes = (IsAuthenticated, IsAdministrator)


class CustomerStatsView(CustomerManagementPermission, APIView):
    def get(self, request):
        stats = User.objects.filter(role=User.Role.USER).aggregate(
            total=Count('id'),
            blocked=Count('id', filter=Q(customer_status=User.CustomerStatus.BLOCKED)),
        )
        stats['active'] = stats['total'] - stats['blocked']
        return Response({
            'total_customers': stats['total'],
            'active_customers': stats['active'],
            'blocked_customers': stats['blocked'],
        })


class CustomerListView(CustomerManagementPermission, APIView):
    page_size = 8

    def get(self, request):
        customers = User.objects.filter(role=User.Role.USER).order_by('-last_login', '-date_joined', '-id')
        try:
            requested_page = max(int(request.query_params.get('page', 1)), 1)
        except (TypeError, ValueError):
            return Response({'detail': 'Page must be a positive integer.'}, status=status.HTTP_400_BAD_REQUEST)
        paginator = Paginator(customers, self.page_size)
        page = paginator.get_page(requested_page)
        stats = User.objects.filter(role=User.Role.USER).aggregate(
            total=Count('id'),
            blocked=Count('id', filter=Q(customer_status=User.CustomerStatus.BLOCKED)),
        )
        blocked = stats['blocked']
        total = stats['total']
        return Response({
            'customers': CustomerSerializer(page.object_list, many=True).data,
            'users': CustomerSerializer(page.object_list, many=True).data,
            'count': total,
            'page': page.number,
            'page_size': self.page_size,
            'total_pages': max(paginator.num_pages, 1),
            'next': page.has_next(),
            'previous': page.has_previous(),
            'statistics': {
                'total_customers': total,
                'active_customers': total - blocked,
                'blocked_customers': blocked,
            },
        })


class CustomerStatusView(CustomerManagementPermission, APIView):
    def post(self, request, customer_id, action):
        if action not in ('block', 'unblock'):
            return Response({'detail': 'Choose a valid customer status action.'}, status=status.HTTP_400_BAD_REQUEST)
        customer = User.objects.filter(pk=customer_id, role=User.Role.USER).first()
        if customer is None:
            return Response({'detail': 'Customer not found.'}, status=status.HTTP_404_NOT_FOUND)
        blocked = action == 'block'
        currently_blocked = customer.customer_status == User.CustomerStatus.BLOCKED
        if currently_blocked == blocked:
            current = 'blocked' if blocked else 'active'
            return Response({'detail': f'This customer is already {current}.'}, status=status.HTTP_400_BAD_REQUEST)
        customer.customer_status = User.CustomerStatus.BLOCKED if blocked else User.CustomerStatus.ACTIVE
        customer.save(update_fields=('customer_status',))
        stats = User.objects.filter(role=User.Role.USER).aggregate(
            total=Count('id'),
            blocked_count=Count('id', filter=Q(customer_status=User.CustomerStatus.BLOCKED)),
        )
        return Response({
            'customer': CustomerSerializer(customer).data,
            'statistics': {
                'total_customers': stats['total'],
                'active_customers': stats['total'] - stats['blocked_count'],
                'blocked_customers': stats['blocked_count'],
            },
            'detail': 'Customer blocked successfully.' if blocked else 'Customer unblocked successfully.',
        })
