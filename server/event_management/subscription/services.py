from datetime import timedelta
from decimal import Decimal

from django.db import transaction
from django.utils import timezone

from .models import SubscriptionPayment, UserSubscription


def handle_stripe_subscription_event(event_type, session):
    metadata = session.get("metadata") or {}
    payment_id = metadata.get("subscription_payment_id")
    if not payment_id:
        return False
    with transaction.atomic():
        payment = SubscriptionPayment.objects.select_for_update().select_related("plan", "user", "subscription").filter(id=payment_id, payment_method="STRIPE").first()
        if payment is None:
            return False
        if event_type == "checkout.session.completed":
            if payment.status == "PAID" and payment.subscription_id:
                return True
            if session.get("payment_status") != "paid":
                payment.status = "FAILED"
                payment.save(update_fields=("status",))
                return True
            if int(session.get("amount_total") or 0) != int(payment.amount * 100) or (session.get("currency") or "").lower() != payment.currency.lower():
                payment.status = "FAILED"
                payment.save(update_fields=("status",))
                return True
            now = timezone.now()
            subscription = UserSubscription.objects.create(
                user=payment.user, plan=payment.plan, starts_at=now,
                ends_at=now + timedelta(days=payment.plan.duration_days),
                payment_method="STRIPE", payment_status="PAID",
                original_price=payment.amount - payment.tax_amount,
                tax_amount=payment.tax_amount, total_paid=payment.amount,
                transaction_reference=payment.reference,
            )
            payment.subscription = subscription
            payment.status = "PAID"
            payment.stripe_payment_intent = str(session.get("payment_intent") or "")
            payment.save(update_fields=("subscription", "status", "stripe_payment_intent"))
        elif event_type in ("checkout.session.expired", "checkout.session.async_payment_failed") and payment.status == "PENDING":
            payment.status = "CANCELLED" if event_type.endswith("expired") else "FAILED"
            payment.save(update_fields=("status",))
    return True
