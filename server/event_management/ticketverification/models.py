from django.conf import settings
from django.db import models

from ticket.models import Ticket


class TicketCheckIn(models.Model):
    class Status(models.TextChoices):
        CHECKED_IN = "CHECKED_IN", "Checked In"

    ticket = models.OneToOneField(Ticket, on_delete=models.PROTECT, related_name="check_in_record")
    organizer = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="ticket_check_ins")
    status = models.CharField(max_length=12, choices=Status.choices, default=Status.CHECKED_IN)
    checked_in_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-checked_in_at",)
