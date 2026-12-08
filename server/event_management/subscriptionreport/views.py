from datetime import timedelta

from django.db.models import OuterRef, Q, Subquery
from django.utils import timezone
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsAdministrator
from accounts.models import User
from subscription.models import UserSubscription


class SubscriptionReportView(APIView):
    permission_classes = (IsAuthenticated, IsAdministrator)
    page_size = 8

    def get(self, request):
        now = timezone.now()
        paid = UserSubscription.objects.filter(
            plan__code__in=("vip", "premium"), payment_status="PAID"
        ).select_related("user", "plan")
        latest_id = UserSubscription.objects.filter(user_id=OuterRef("user_id")).order_by("-created_at", "-id").values("id")[:1]
        active = paid.filter(
            id=Subquery(latest_id), status=UserSubscription.Status.ACTIVE, ends_at__gt=now
        )

        plan_filter = (request.query_params.get("plan") or "ALL").lower()
        if plan_filter in ("vip", "premium"):
            paid = paid.filter(plan__code=plan_filter)
        elif plan_filter != "all":
            return Response({"detail": "plan must be ALL, VIP or PREMIUM."}, status=400)

        query = (request.query_params.get("q") or "").strip()
        if query:
            paid = paid.filter(
                Q(user__first_name__icontains=query)
                | Q(user__last_name__icontains=query)
                | Q(user__username__icontains=query)
                | Q(user__email__icontains=query)
            )

        try:
            page = max(1, int(request.query_params.get("page", 1)))
        except (TypeError, ValueError):
            return Response({"detail": "page must be a positive integer."}, status=400)
        count = paid.count()
        page_count = max(1, (count + self.page_size - 1) // self.page_size)
        page = min(page, page_count)
        rows = []
        for subscription in paid.order_by("-created_at")[(page - 1) * self.page_size : page * self.page_size]:
            user = subscription.user
            rows.append({
                "id": subscription.id,
                "name": user.get_full_name().strip() or user.username,
                "email": user.email,
                "account_type": "Organizer" if user.role == "ORGANIZER" else "User",
                "subscription_type": subscription.plan.name,
                "plan": subscription.plan.code,
                "start_date": subscription.starts_at,
                "expiry_date": subscription.ends_at,
                "status": (
                    "Expired" if subscription.ends_at <= now or subscription.status == UserSubscription.Status.EXPIRED
                    else subscription.status.title()
                ),
            })

        def distinct_active(code=None):
            query_set = active
            if code:
                query_set = query_set.filter(plan__code=code)
            return query_set.values("user_id").distinct().count()

        expiring = active.filter(ends_at__lte=now + timedelta(days=5)).values("user_id").distinct().count()
        return Response({
            "overview": {
                "total_subscribers": distinct_active(),
                "vip_users": distinct_active("vip"),
                "premium_users": distinct_active("premium"),
                "expiring_soon": expiring,
            },
            "subscriptions": rows,
            "count": count,
            "page": page,
            "page_size": self.page_size,
            "page_count": page_count,
        })


class SubscriptionPlanCountsView(APIView):
    permission_classes = (IsAuthenticated, IsAdministrator)

    def get(self, request):
        now = timezone.now()
        latest_id = UserSubscription.objects.filter(user_id=OuterRef("user_id")).order_by("-created_at", "-id").values("id")[:1]
        active = UserSubscription.objects.filter(
            id=Subquery(latest_id),
            user__role__in=("USER", "ORGANIZER"),
            status=UserSubscription.Status.ACTIVE,
            payment_status="PAID",
            ends_at__gt=now,
        )
        # Paid plans are counted distinctly per account; starter is the fallback plan.
        paid_accounts = active.filter(plan__code__in=("vip", "premium")).values("user_id").distinct().count()
        total_accounts = User.objects.filter(role__in=(User.Role.USER, User.Role.ORGANIZER)).count()
        counts = {
            "vip": active.filter(plan__code="vip").values("user_id").distinct().count(),
            "premium": active.filter(plan__code="premium").values("user_id").distinct().count(),
            "starter": max(0, total_accounts - paid_accounts),
        }
        return Response({"counts": counts})
