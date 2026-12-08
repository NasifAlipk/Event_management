from django.urls import path

from .views import ApproveOrganizerTicketView, OrganizerVerificationEventsView, RejectOrganizerTicketView, VerifyOrganizerTicketView

urlpatterns = [
    path("events/", OrganizerVerificationEventsView.as_view(), name="verification-events"),
    path("events/<int:event_id>/verify/", VerifyOrganizerTicketView.as_view(), name="verify-organizer-ticket"),
    path("events/<int:event_id>/tickets/<uuid:ticket_id>/approve/", ApproveOrganizerTicketView.as_view(), name="approve-organizer-ticket"),
    path("events/<int:event_id>/tickets/<uuid:ticket_id>/reject/", RejectOrganizerTicketView.as_view(), name="reject-organizer-ticket"),
]
