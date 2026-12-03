from django.urls import path

from .views import MySubscriptionView, PlansView, SubscriptionQuoteView, WalletSubscriptionPaymentView

urlpatterns = [
    path("plans/", PlansView.as_view()),
    path("quote/", SubscriptionQuoteView.as_view()),
    path("pay/wallet/", WalletSubscriptionPaymentView.as_view()),
    path("me/", MySubscriptionView.as_view()),
]
