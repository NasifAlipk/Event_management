from django.urls import path

from .views import AdminSubscriptionPlansView, MySubscriptionView, PlansView, StripeSubscriptionSessionView, StripeSubscriptionStatusView, SubscriptionEligibilityView, SubscriptionQuoteView, SubscriptionUsageView, WalletSubscriptionPaymentView

urlpatterns = [
    path("plans/", PlansView.as_view()),
    path("admin/plans/", AdminSubscriptionPlansView.as_view()),
    path("quote/", SubscriptionQuoteView.as_view()),
    path("eligibility/", SubscriptionEligibilityView.as_view()),
    path("pay/wallet/", WalletSubscriptionPaymentView.as_view()),
    path("pay/stripe/", StripeSubscriptionSessionView.as_view()),
    path("pay/stripe/<str:session_id>/", StripeSubscriptionStatusView.as_view()),
    path("me/", MySubscriptionView.as_view()),
    path("usage/", SubscriptionUsageView.as_view()),
]
