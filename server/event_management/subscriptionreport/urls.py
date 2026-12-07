from django.urls import path

from .views import SubscriptionPlanCountsView, SubscriptionReportView

urlpatterns = [
    path("", SubscriptionReportView.as_view(), name="subscription-report"),
    path("plan-counts/", SubscriptionPlanCountsView.as_view(), name="subscription-plan-counts"),
]
