from rest_framework import serializers

from .models import SubscriptionPlan, UserSubscription


class SubscriptionPlanSerializer(serializers.ModelSerializer):
    class Meta:
        model = SubscriptionPlan
        fields = ("id", "code", "name", "price", "billing_duration", "duration_days", "description", "features", "is_popular")


class UserSubscriptionSerializer(serializers.ModelSerializer):
    plan = SubscriptionPlanSerializer(read_only=True)

    class Meta:
        model = UserSubscription
        fields = ("id", "plan", "starts_at", "ends_at", "status", "payment_method", "payment_status", "original_price", "discount_amount", "tax_amount", "total_paid", "created_at")
