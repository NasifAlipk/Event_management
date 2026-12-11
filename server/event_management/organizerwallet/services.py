from decimal import Decimal

from django.db import transaction

from checkout.models import CheckoutOrder
from subscription.models import UserSubscription
from ticket.models import Ticket

from .models import OrganizerWallet, OrganizerWalletTransaction


def _apply(wallet, *, amount, transaction_type, reason, description, reference, event=None):
    if OrganizerWalletTransaction.objects.filter(reference=reference).exists():
        return
    amount = Decimal(amount)
    wallet.balance = (wallet.balance + amount) if transaction_type == "CREDIT" else (wallet.balance - amount)
    wallet.save(update_fields=("balance", "updated_at"))
    OrganizerWalletTransaction.objects.create(wallet=wallet, event=event, amount=amount, balance_after=wallet.balance, transaction_type=transaction_type, reason=reason, description=description, reference=reference)


@transaction.atomic
def sync_organizer_wallet(user):
    wallet, _ = OrganizerWallet.objects.select_for_update().get_or_create(user=user)
    paid_orders = CheckoutOrder.objects.filter(event__organizer=user, status=CheckoutOrder.Status.PAID).select_related("event")
    for order in paid_orders.iterator():
        _apply(wallet, amount=order.total, transaction_type="CREDIT", reason=OrganizerWalletTransaction.Reason.EVENT_TOTAL, description=f"Ticket sales: {order.event.title}", reference=f"EVENT_TOTAL:{order.pk}", event=order.event)
        if not Ticket.objects.filter(order=order, status=Ticket.Status.VALID).exists():
            _apply(wallet, amount=order.total, transaction_type="DEBIT", reason=OrganizerWalletTransaction.Reason.REFUND, description=f"Refund for cancelled tickets: {order.event.title}", reference=f"EVENT_REFUND:{order.pk}", event=order.event)
    subscriptions = UserSubscription.objects.filter(user=user, payment_method="WALLET", payment_status="PAID").select_related("plan")
    for subscription in subscriptions.iterator():
        _apply(wallet, amount=subscription.total_paid, transaction_type="DEBIT", reason=OrganizerWalletTransaction.Reason.SUBSCRIPTION_PURCHASE, description=f"Subscription purchase: {subscription.plan.name}", reference=f"SUBSCRIPTION:{subscription.transaction_reference}")
    return wallet

