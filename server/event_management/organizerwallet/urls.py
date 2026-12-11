from django.urls import path

from .views import OrganizerWalletView

urlpatterns = [path("", OrganizerWalletView.as_view(), name="organizer-wallet")]
