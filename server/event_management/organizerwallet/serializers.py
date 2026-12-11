from rest_framework import serializers

from .models import OrganizerWalletTransaction


class OrganizerWalletTransactionSerializer(serializers.ModelSerializer):
    event_name = serializers.CharField(source="event.title", read_only=True, allow_null=True)

    class Meta:
        model = OrganizerWalletTransaction
        fields = ("id", "event_name", "amount", "balance_after", "transaction_type", "reason", "description", "created_at")
