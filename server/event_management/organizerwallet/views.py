from datetime import timedelta

from django.utils import timezone
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import OrganizerWalletTransaction
from .serializers import OrganizerWalletTransactionSerializer
from .services import sync_organizer_wallet


class OrganizerWalletView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        if getattr(request.user, "role", None) != "ORGANIZER":
            return Response({"detail": "Organizer access is required."}, status=403)
        wallet = sync_organizer_wallet(request.user)
        transactions = OrganizerWalletTransaction.objects.filter(wallet=wallet).select_related("event")
        reason = request.query_params.get("type", "ALL").upper()
        if reason != "ALL":
            transactions = transactions.filter(reason=reason)
        period = request.query_params.get("period", "ALL")
        if period.isdigit():
            transactions = transactions.filter(created_at__gte=timezone.now() - timedelta(days=int(period)))
        page = max(int(request.query_params.get("page", 1) or 1), 1)
        page_size = 8
        total = transactions.count()
        transactions = transactions[(page - 1) * page_size: page * page_size]
        return Response({"balance": wallet.balance, "transactions": OrganizerWalletTransactionSerializer(transactions, many=True).data, "count": total, "page": page, "page_size": page_size, "total_pages": max(1, (total + page_size - 1) // page_size)})
