from django.urls import path

from .views import MyEventsView

urlpatterns = [path("", MyEventsView.as_view(), name="my-events")]
