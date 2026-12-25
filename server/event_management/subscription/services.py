from datetime import timedelta
from decimal import Decimal
import logging
import math

from django.contrib.auth import get_user_model
from django.db import transaction
from django.db.models import Count
from django.utils.timezone import localdate
from django.utils import timezone

from .models import SubscriptionPayment, SubscriptionPlan, UserSubscription

logger = logging.getLogger(__name__)


LIMITS = {
    "starter": {"events_created": 5, "coupons_created": 2, "events_booked": 10},
    "vip": {"events_created": 25, "coupons_created": 10, "events_booked": 25},
    "premium": {"events_created": None, "coupons_created": None, "events_booked": None},
}

PURCHASE_RESTRICTION_DAYS = 30


def subscription_purchase_status(user, now=None):
    role = getattr(user, "role", None)
    User = get_user_model()
    if role not in (User.Role.USER, User.Role.ORGANIZER):
        return {"eligible": True, "code": None, "detail": None}

    now = now or timezone.now()
    pending = SubscriptionPayment.objects.filter(
        user=user, payment_method="STRIPE", status="PENDING",
    ).select_related("plan").order_by("-created_at").first()
    if pending:
        return {
            "eligible": False,
            "code": "subscription_payment_pending",
            "detail": f"Your {pending.plan.name} subscription payment is still being processed. Please complete or wait for it to expire before starting another purchase.",
            "pending_payment": True,
        }

    cutoff = now - timedelta(days=PURCHASE_RESTRICTION_DAYS)
    recent = UserSubscription.objects.filter(
        user=user,
        plan__code__in=("vip", "premium"),
        payment_status="PAID",
        starts_at__gt=cutoff,
        starts_at__lte=now,
    ).select_related("plan").order_by("-starts_at").first()
    if not recent:
        return {"eligible": True, "code": None, "detail": None}

    available_at = recent.starts_at + timedelta(days=PURCHASE_RESTRICTION_DAYS)
    remaining_seconds = max(0, math.ceil((available_at - now).total_seconds()))
    return {
        "eligible": remaining_seconds == 0,
        "code": "subscription_restricted" if remaining_seconds else None,
        "detail": (
            f"Your {recent.plan.name} subscription was recently purchased. You can purchase or switch to another plan after the 30-day subscription period is completed."
            if remaining_seconds else None
        ),
        "plan_name": recent.plan.name,
        "restriction_until": available_at,
        "remaining_seconds": remaining_seconds,
        "pending_payment": False,
    }


def subscription_purchase_error(user, now=None):
    status = subscription_purchase_status(user, now=now)
    if status["eligible"]:
        return None
    return {
        "detail": status["detail"],
        "code": status["code"],
        "plan_name": status.get("plan_name"),
        "restriction_until": status.get("restriction_until"),
        "remaining_seconds": status.get("remaining_seconds"),
        "pending_payment": status.get("pending_payment", False),
    }


def current_subscription(user):
    now = timezone.now()
    UserSubscription.objects.filter(user=user, status=UserSubscription.Status.ACTIVE, ends_at__lte=now).update(status=UserSubscription.Status.EXPIRED)
    return UserSubscription.objects.filter(user=user, status=UserSubscription.Status.ACTIVE, payment_status="PAID", ends_at__gt=now).select_related("plan").first()


def ensure_starter_subscription(user):
    """Create one free Starter record for newly-created accounts."""
    active_paid = UserSubscription.objects.filter(user=user, status=UserSubscription.Status.ACTIVE, payment_status="PAID", plan__code__in=("vip", "premium"), ends_at__gt=timezone.now()).exists()
    if active_paid:
        return current_subscription(user)
    starter = SubscriptionPlan.objects.get(code="starter")
    existing = UserSubscription.objects.filter(user=user, plan=starter).first()
    if existing:
        return existing
    now = timezone.now()
    return UserSubscription.objects.create(
        user=user, plan=starter, starts_at=now,
        ends_at=now + timedelta(days=36500), status=UserSubscription.Status.ACTIVE,
        payment_method="SYSTEM", payment_status="PAID", original_price=0,
        discount_amount=0, tax_amount=0, total_paid=0,
        transaction_reference=f"STARTER:{user.pk}",
    )


def plan_for_user(user):
    subscription = current_subscription(user)
    if subscription:
        return subscription.plan, subscription
    return SubscriptionPlan.objects.get(code="starter"), None


def monthly_usage(user):
    from coupon.models import Coupon
    from event.models import Event
    from checkout.models import CheckoutOrder
    first_day = localdate().replace(day=1)
    event_count = Event.objects.filter(organizer=user, created_at__date__gte=first_day).count()
    coupon_count = Coupon.objects.filter(organizer=user, created_at__date__gte=first_day).count()
    booked_count = CheckoutOrder.objects.filter(user=user, status=CheckoutOrder.Status.PAID, created_at__date__gte=first_day).values("event_id").distinct().count()
    return {"events_created": event_count, "coupons_created": coupon_count, "events_booked": booked_count}


def usage_for_user(user):
    plan, subscription = plan_for_user(user)
    usage = monthly_usage(user)
    limits = LIMITS.get(plan.code, LIMITS["starter"])
    return {"plan": plan, "subscription": subscription, "usage": usage, "limits": limits}


# the restriction function
def limit_error(user, action):
    # Using (info) (limit_error) know the user's plan
    info = usage_for_user(user)
    # Monthly limit
    limit = info["limits"].get(action)
    #already created
    current = info["usage"].get(action, 0)
    if limit is None or current < limit:
        return None
    upgrade = "VIP" if info["plan"].code == "starter" else "Premium"
    labels = {"events_created": "event creation", "coupons_created": "coupon creation", "events_booked": "event booking"}
    return {"detail": f"You have reached your monthly {labels[action]} limit on the {info['plan'].name} plan. Upgrade to {upgrade} to continue.", "plan": info["plan"].name, "limit": limit, "current_usage": current, "action": action, "upgrade_plan": upgrade}


def handle_stripe_subscription_event(event_type, session):
    metadata = session.get("metadata") or {}
    payment_id = metadata.get("subscription_payment_id")
    if not payment_id:
        return False
    with transaction.atomic():
        payment_owner = SubscriptionPayment.objects.filter(id=payment_id, payment_method="STRIPE").values_list("user_id", flat=True).first()
        if payment_owner is None:
            return False
        # Serialize activation with purchase requests for this account.
        locked_user = get_user_model().objects.select_for_update().filter(pk=payment_owner).first()
        if locked_user is None:
            return False
        payment = SubscriptionPayment.objects.select_for_update().filter(id=payment_id, payment_method="STRIPE").first()
        if payment is None:
            return False
        if metadata.get("user_id") and str(payment.user_id) != str(metadata["user_id"]):
            logger.warning("Stripe subscription user mismatch for payment %s", payment_id)
            return False
        if metadata.get("plan_code") and payment.plan.code != metadata["plan_code"]:
            logger.warning("Stripe subscription plan mismatch for payment %s", payment_id)
            return False
        session_id = session.get("id")
        if payment.stripe_session_id and session_id and payment.stripe_session_id != session_id:
            logger.warning("Stripe session mismatch for payment %s", payment_id)
            return False
        if event_type == "checkout.session.completed":
            if payment.status == "PAID" and payment.subscription_id and payment.subscription.status == UserSubscription.Status.ACTIVE:
                return True
            if payment.status != "PENDING":
                return True
            if session.get("payment_status") != "paid":
                payment.status = "FAILED"
                payment.save(update_fields=("status",))
                return True
            if int(session.get("amount_total") or 0) != int(payment.amount * 100) or (session.get("currency") or "").lower() != payment.currency.lower():
                payment.status = "FAILED"
                payment.save(update_fields=("status",))
                return True
            existing = UserSubscription.objects.filter(transaction_reference=payment.reference).first()
            if existing:
                payment.subscription = existing
                payment.status = "PAID"
                payment.stripe_payment_intent = str(session.get("payment_intent") or "")
                payment.save(update_fields=("subscription", "status", "stripe_payment_intent"))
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
