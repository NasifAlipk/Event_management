from django.urls import path

from .views import MySubscriptionView, PlansView, StripeSubscriptionSessionView, StripeSubscriptionStatusView, SubscriptionQuoteView, WalletSubscriptionPaymentView

urlpatterns = [
    path("plans/", PlansView.as_view()),
    path("quote/", SubscriptionQuoteView.as_view()),
    path("pay/wallet/", WalletSubscriptionPaymentView.as_view()),
    path("pay/stripe/", StripeSubscriptionSessionView.as_view()),
    path("pay/stripe/<str:session_id>/", StripeSubscriptionStatusView.as_view()),
    path("me/", MySubscriptionView.as_view()),
]
