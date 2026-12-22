from rest_framework import serializers

from .models import SubscriptionPlan, UserSubscription


class SubscriptionPlanSerializer(serializers.ModelSerializer):
    class Meta:
        model = SubscriptionPlan
        fields = ("id", "code", "name", "price", "billing_duration", "duration_days", "description", "features", "is_popular")


class SubscriptionPlanPriceUpdateSerializer(serializers.Serializer):
    vip_price = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        required=False,
        error_messages={
            "invalid": "Please enter a valid subscription price.",
            "max_digits": "Please enter a valid subscription price.",
            "max_decimal_places": "Please enter a valid subscription price.",
            "max_whole_digits": "Please enter a valid subscription price.",
        },
    )
    premium_price = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        required=False,
        error_messages={
            "invalid": "Please enter a valid subscription price.",
            "max_digits": "Please enter a valid subscription price.",
            "max_decimal_places": "Please enter a valid subscription price.",
            "max_whole_digits": "Please enter a valid subscription price.",
        },
    )

    def validate(self, attrs):
        if not attrs:
            raise serializers.ValidationError("Please enter a valid subscription price.")

        plans = self.context["plans"]
        vip_price = attrs.get("vip_price", plans["vip"].price)
        premium_price = attrs.get("premium_price", plans["premium"].price)

        if vip_price <= 0:
            raise serializers.ValidationError({"vip_price": "VIP plan price must be greater than zero."})
        if premium_price <= 0:
            raise serializers.ValidationError({"premium_price": "Premium plan price must be greater than zero."})
        if premium_price <= vip_price:
            raise serializers.ValidationError({
                "premium_price": "Invalid subscription pricing. The Premium plan price must always be higher than the VIP plan price."
            })

        attrs["vip_price"] = vip_price
        attrs["premium_price"] = premium_price
        return attrs


class UserSubscriptionSerializer(serializers.ModelSerializer):
    plan = SubscriptionPlanSerializer(read_only=True)

    class Meta:
        model = UserSubscription
        fields = ("id", "plan", "starts_at", "ends_at", "status", "payment_method", "payment_status", "original_price", "discount_amount", "tax_amount", "total_paid", "created_at")
