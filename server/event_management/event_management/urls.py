
from django.contrib import admin
from django.conf import settings
from django.conf.urls.static import static
from django.urls import include, path

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/auth/', include('accounts.urls')),
    path('api/admin/', include('Admin.urls')),
    path('api/customer/', include('customer.urls')),
    path('api/admin-dashboard/', include('admindashboard.urls')),
    path('api/organizer/', include('organizer.urls')),
    path('api/events/', include('event.urls')),
    path('api/coupons/', include('coupon.urls')),
    path('api/organizer-dashboard/', include('organizerdashboard.urls')),
    path('api/checkout/', include('checkout.urls')),
    path('api/payment-methods/', include('paymentmethod.urls')),
    path('api/tickets/', include('ticket.urls')),
    path('api/profile/', include('profile.urls')),
    path('api/wallet/', include('wallet.urls')),
    path('api/subscriptions/', include('subscription.urls')),
    path('api/subscription-report/', include('subscriptionreport.urls')),
    path('api/my-events/', include('myevent.urls')),
    path('api/ticket-verification/', include('ticketverification.urls')),
    path('api/chatbot/', include('aichatbot.urls')),
    path('api/finance/', include('finance.urls')),
    path('api/organizer-wallet/', include('organizerwallet.urls')),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)


