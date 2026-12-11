from django.conf import settings
from django.db import models

from event.models import Event


class OrganizerWallet(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="organizer_wallet")
    balance = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    updated_at = models.DateTimeField(auto_now=True)


class OrganizerWalletTransaction(models.Model):
    class TransactionType(models.TextChoices):
        CREDIT = "CREDIT", "Credit"
        DEBIT = "DEBIT", "Debit"

    class Reason(models.TextChoices):
        EVENT_TOTAL = "EVENT_TOTAL", "Event Total"
        REFUND = "REFUND", "Refund"
        SUBSCRIPTION_PURCHASE = "SUBSCRIPTION_PURCHASE", "Subscription Purchase"

    wallet = models.ForeignKey(OrganizerWallet, on_delete=models.CASCADE, related_name="transactions")
    event = models.ForeignKey(Event, null=True, blank=True, on_delete=models.SET_NULL, related_name="organizer_wallet_transactions")
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    balance_after = models.DecimalField(max_digits=12, decimal_places=2)
    transaction_type = models.CharField(max_length=8, choices=TransactionType.choices)
    reason = models.CharField(max_length=32, choices=Reason.choices)
    description = models.CharField(max_length=255, blank=True, default="")
    reference = models.CharField(max_length=160, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-created_at", "-id")
