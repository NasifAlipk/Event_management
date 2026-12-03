import uuid
from datetime import timedelta
from decimal import Decimal, ROUND_HALF_UP

from django.db import transaction
from django.utils import timezone
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from wallet.models import Wallet, WalletTransaction
from .models import SubscriptionPayment, SubscriptionPlan, UserSubscription
from .serializers import SubscriptionPlanSerializer, UserSubscriptionSerializer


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


class SubscriptionQuoteView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request):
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
        plan = SubscriptionPlan.objects.filter(code=request.data.get("plan"), is_active=True).first()
        if not plan:
            return Response({"detail": "This subscription plan is unavailable."}, status=404)
        reference = str(request.data.get("idempotency_key") or "").strip() or str(uuid.uuid4())
        transaction_reference = f"SUBSCRIPTION:{request.user.id}:{reference}"
        with transaction.atomic():
            previous = UserSubscription.objects.filter(user=request.user, transaction_reference=transaction_reference).select_related("plan").first()
            if previous:
                return Response({"status": previous.payment_status, "subscription": UserSubscriptionSerializer(previous).data})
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


class MySubscriptionView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        subscriptions = UserSubscription.objects.filter(user=request.user).select_related("plan")
        return Response({"subscriptions": UserSubscriptionSerializer(subscriptions, many=True).data})
