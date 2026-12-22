from django.urls import path

from .views import CustomerListView, CustomerStatsView, CustomerStatusView


urlpatterns = [
    path('customers/', CustomerListView.as_view(), name='customer-list'),
    path('customers/stats/', CustomerStatsView.as_view(), name='customer-stats'),
    path('customers/<int:customer_id>/<str:action>/', CustomerStatusView.as_view(), name='customer-status'),
]
