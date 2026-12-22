import uuid
import stripe
from django.conf import settings
from django.contrib.auth import get_user_model
from datetime import timedelta
from decimal import Decimal, ROUND_HALF_UP

from django.db import transaction
from django.utils import timezone
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsAdministrator
from wallet.models import Wallet, WalletTransaction
from .models import SubscriptionPayment, SubscriptionPlan, UserSubscription
from .serializers import SubscriptionPlanPriceUpdateSerializer, SubscriptionPlanSerializer, UserSubscriptionSerializer
from .services import handle_stripe_subscription_event, subscription_purchase_error, subscription_purchase_status, usage_for_user

stripe.api_key = settings.STRIPE_SECRET_KEY


GST_RATE = Decimal("0.18")
WALLET_DISCOUNT_RATE = Decimal("0.10")


def quote(plan, payment_method):
    discount = (plan.price * WALLET_DISCOUNT_RATE).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP) if payment_method == "WALLET" else Decimal("0.00")
    taxable = max(plan.price - discount, Decimal("0.00"))
    tax = (taxable * GST_RATE).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    return {"price": plan.price, "discount": discount, "tax": tax, "total": taxable + tax}


class PlansView(APIView):
    permission_classes = (AllowAny,)

    def get(self, request):
        return Response({"plans": SubscriptionPlanSerializer(SubscriptionPlan.objects.filter(is_active=True), many=True).data})


class AdminSubscriptionPlansView(APIView):
    permission_classes = (IsAuthenticated, IsAdministrator)
    plan_codes = ("vip", "premium")

    @classmethod
    def plans_by_code(cls, lock=False):
        plans = SubscriptionPlan.objects.filter(code__in=cls.plan_codes)
        if lock:
            plans = plans.select_for_update()
        return {plan.code: plan for plan in plans.order_by("code")}

    def get(self, request):
        plans = self.plans_by_code()
        if len(plans) != len(self.plan_codes):
            return Response({"detail": "VIP and Premium subscription plans must both exist."}, status=404)
        return Response({"plans": SubscriptionPlanSerializer([plans[code] for code in self.plan_codes], many=True).data})

    def put(self, request):
        with transaction.atomic():
            plans = self.plans_by_code(lock=True)
            if len(plans) != len(self.plan_codes):
                return Response({"detail": "VIP and Premium subscription plans must both exist."}, status=404)

            serializer = SubscriptionPlanPriceUpdateSerializer(
                data=request.data,
                context={"plans": plans},
            )
            serializer.is_valid(raise_exception=True)
            for code in self.plan_codes:
                plan = plans[code]
                plan.price = serializer.validated_data[f"{code}_price"]
                plan.save(update_fields=("price",))

        return Response({"plans": SubscriptionPlanSerializer([plans[code] for code in self.plan_codes], many=True).data})


class SubscriptionQuoteView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request):
        restriction = subscription_purchase_error(request.user)
        if restriction:
            return Response(restriction, status=400)
        plan = SubscriptionPlan.objects.filter(code=request.data.get("plan"), is_active=True).first()
        if not plan:
            return Response({"detail": "This subscription plan is unavailable."}, status=404)
        method = str(request.data.get("payment_method", "WALLET")).upper()
        if method not in ("WALLET", "STRIPE"):
            return Response({"detail": "Select a valid payment method."}, status=400)
        values = quote(plan, method)
        balance = Wallet.objects.filter(user=request.user).values_list("balance", flat=True).first() or Decimal("0.00")
        return Response({"plan": SubscriptionPlanSerializer(plan).data, "payment_method": method, "wallet_balance": balance, "pricing": values})


class WalletSubscriptionPaymentView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request):
        reference = str(request.data.get("idempotency_key") or "").strip() or str(uuid.uuid4())
        transaction_reference = f"SUBSCRIPTION:{request.user.id}:{reference}"
        with transaction.atomic():
            user = get_user_model().objects.select_for_update().get(pk=request.user.pk)
            previous = UserSubscription.objects.filter(user=request.user, transaction_reference=transaction_reference).select_related("plan").first()
            if previous:
                return Response({"status": previous.payment_status, "subscription": UserSubscriptionSerializer(previous).data})
            plan = SubscriptionPlan.objects.select_for_update().filter(code=request.data.get("plan"), is_active=True).first()
            if not plan:
                return Response({"detail": "This subscription plan is unavailable."}, status=404)
            restriction = subscription_purchase_error(user)
            if restriction:
                return Response(restriction, status=400)
            values = quote(plan, "WALLET")
            wallet, _ = Wallet.objects.select_for_update().get_or_create(user=request.user)
            if wallet.balance < values["total"]:
                return Response({"detail": "Insufficient wallet balance for this subscription."}, status=400)
            now = timezone.now()
            subscription = UserSubscription.objects.create(user=request.user, plan=plan, starts_at=now, ends_at=now + timedelta(days=plan.duration_days), payment_method="WALLET", payment_status="PAID", original_price=values["price"], discount_amount=values["discount"], tax_amount=values["tax"], total_paid=values["total"], transaction_reference=transaction_reference)
            wallet.balance -= values["total"]
            wallet.save(update_fields=("balance", "updated_at"))
            WalletTransaction.objects.create(wallet=wallet, amount=values["total"], balance_after=wallet.balance, transaction_type=WalletTransaction.TransactionType.DEBIT, reason=WalletTransaction.Reason.SUBSCRIPTION_PURCHASE, description=f"Subscription purchase: {plan.name}", reference=transaction_reference)
            SubscriptionPayment.objects.create(subscription=subscription, user=request.user, plan=plan, payment_method="WALLET", amount=values["total"], status="PAID", reference=transaction_reference)
        return Response({"status": "PAID", "wallet_balance": wallet.balance, "subscription": UserSubscriptionSerializer(subscription).data})


class StripeSubscriptionSessionView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request):
        reference = f"SUBSCRIPTION_STRIPE:{request.user.id}:{uuid.uuid4()}"
        with transaction.atomic():
            user = get_user_model().objects.select_for_update().get(pk=request.user.pk)
            plan = SubscriptionPlan.objects.select_for_update().filter(code=request.data.get("plan"), is_active=True).first()
            if not plan or plan.code == "starter":
                return Response({"detail": "Select an available paid subscription plan."}, status=400)
            restriction = subscription_purchase_error(user)
            if restriction:
                return Response(restriction, status=400)
            values = quote(plan, "STRIPE")
            payment = SubscriptionPayment.objects.create(user=user, plan=plan, payment_method="STRIPE", amount=values["total"], tax_amount=values["tax"], status="PENDING", reference=reference)
        try:
            session = stripe.checkout.Session.create(
                mode="payment",
                line_items=[{"price_data": {"currency": "inr", "product_data": {"name": f"Eventora {plan.name} subscription"}, "unit_amount": int(values["total"] * 100)}, "quantity": 1}],
                customer_email=request.user.email,
                success_url=f"{settings.FRONTEND_URL.rstrip('/')}/subscription/checkout/success?session_id={{CHECKOUT_SESSION_ID}}",
                cancel_url=f"{settings.FRONTEND_URL.rstrip('/')}/subscription/checkout?plan={plan.code}&cancelled=1",
                metadata={"payment_type": "SUBSCRIPTION", "subscription_payment_id": str(payment.id), "user_id": str(request.user.id), "plan_code": plan.code},
            )
        except stripe.error.StripeError as error:
            payment.status = "FAILED"
            payment.save(update_fields=("status",))
            return Response({"detail": str(error)}, status=502)
        payment.stripe_session_id = session.id
        payment.save(update_fields=("stripe_session_id",))
        return Response({"checkout_url": session.url, "session_id": session.id})


class StripeSubscriptionStatusView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, session_id):
        payment = SubscriptionPayment.objects.filter(stripe_session_id=session_id, user=request.user).select_related("subscription", "plan").first()
        if payment is None:
            return Response({"detail": "Subscription payment not found."}, status=404)
        active = bool(payment.subscription_id and payment.status == "PAID" and payment.subscription.status == UserSubscription.Status.ACTIVE)
        status_value = "PAID" if active else payment.status
        return Response({"status": status_value, "subscription": UserSubscriptionSerializer(payment.subscription).data if payment.subscription_id else None})


class MySubscriptionView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        subscriptions = UserSubscription.objects.filter(user=request.user).select_related("plan")
        return Response({"subscriptions": UserSubscriptionSerializer(subscriptions, many=True).data})


class SubscriptionUsageView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        info = usage_for_user(request.user)
        subscription = info["subscription"]
        return Response({
            "plan": SubscriptionPlanSerializer(info["plan"]).data,
            "status": subscription.status if subscription else "ACTIVE",
            "starts_at": subscription.starts_at if subscription else None,
            "ends_at": subscription.ends_at if subscription else None,
            "usage": info["usage"],
            "limits": info["limits"],
            "role": request.user.role,
        })


class SubscriptionEligibilityView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        return Response(subscription_purchase_status(request.user))
