import secrets
from collections import OrderedDict
from datetime import datetime

from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from django.core.paginator import Paginator
from django.db.models import Exists, OuterRef

from .models import Ticket
from .permissions import IsAdministrator
from .serializers import AdminTicketSerializer, TicketSerializer
from profile.services import cancellation_allowed
from ticketverification.models import TicketCheckIn


class MyTicketsView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        tickets = Ticket.objects.filter(user=request.user).select_related("event", "user", "order")
        order_id = request.query_params.get("order_id")
        if order_id:
            tickets = tickets.filter(order_id=order_id)
        return Response({"tickets": TicketSerializer(tickets, many=True, context={"request": request}).data})


class ProfileTicketsView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        tickets = Ticket.objects.filter(
            user=request.user,
            order__status="PAID",
        ).select_related("event", "user", "order")
        grouped = OrderedDict()
        now = timezone.localtime()
        for ticket in tickets:
            key = str(ticket.order_id)
            if key not in grouped:
                start = timezone.make_aware(
                    datetime.combine(ticket.event.start_date, ticket.event.start_time),
                    timezone.get_current_timezone(),
                )
                grouped[key] = {
                    "id": key,
                    "ticket": TicketSerializer(ticket, context={"request": request}).data,
                    "tickets": [],
                    "booking_id": key,
                    "booking_date": ticket.order.created_at,
                    "payment_method": "Stripe" if ticket.order.stripe_session_id else "Wallet",
                    "ticket_amount": ticket.order.ticket_price,
                    "convenience_fee": ticket.order.convenience_fee,
                    "gst": ticket.order.gst,
                    "coupon_discount": ticket.order.coupon_discount,
                    "wallet_discount": ticket.order.wallet_discount,
                    "total_amount": ticket.order.total,
                    "payment_status": ticket.order.status,
                    "ticket_count": 0,
                    "ticket_types": {},
                    "attended": start <= now and ticket.status != Ticket.Status.CANCELLED,
                    "ticket_ids": [],
                    "can_cancel": cancellation_allowed(ticket.event) and ticket.status == Ticket.Status.VALID,
                    "cancelled": ticket.status == Ticket.Status.CANCELLED,
                }
            booking = grouped[key]
            booking["tickets"].append(TicketSerializer(ticket, context={"request": request}).data)
            booking["ticket_count"] += 1
            booking["ticket_ids"].append(str(ticket.id))
            booking["ticket_types"][ticket.ticket_type] = booking["ticket_types"].get(ticket.ticket_type, 0) + 1
            booking["can_cancel"] = booking["can_cancel"] and ticket.status == Ticket.Status.VALID
            if ticket.status == Ticket.Status.CANCELLED:
                booking["attended"] = False
                booking["cancelled"] = True

        bookings = []
        for booking in grouped.values():
            booking["ticket_types"] = ", ".join(
                f"{label} × {count}" for label, count in booking["ticket_types"].items()
            )
            bookings.append(booking)
        attended = {item["ticket"]["event_id"] for item in bookings if item["attended"]}
        cancelled_count = tickets.filter(status=Ticket.Status.CANCELLED).count()
        total_bookings = len(bookings)
        page_number = request.query_params.get("page")
        page_count = 1
        if page_number:
            paginator = Paginator(bookings, 9)
            page = paginator.get_page(max(1, int(page_number or 1)))
            bookings = list(page.object_list)
            page_number = page.number
            page_count = paginator.num_pages
        return Response({
            "bookings": bookings,
            "tickets_booked": sum(item["ticket_count"] for item in grouped.values()),
            "events_attended": len(attended),
            "cancelled_tickets": cancelled_count,
            "total_bookings": total_bookings,
            "page": int(page_number) if page_number else 1,
            "page_size": 9 if page_number else total_bookings,
            "page_count": page_count,
        })


class TicketDetailView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, ticket_id):
        ticket = get_object_or_404(Ticket.objects.select_related("event", "user", "order"), id=ticket_id, user=request.user)
        return Response(TicketSerializer(ticket, context={"request": request}).data)


class VerifyTicketView(APIView):
    permission_classes = (AllowAny,)

    def get(self, request, ticket_id):
        ticket = Ticket.objects.filter(id=ticket_id).select_related("event").first()
        token = request.query_params.get("token", "")
        if ticket is None or not token or not secrets.compare_digest(str(token), ticket.verification_token):
            return Response({"valid": False, "status": "INVALID", "detail": "This ticket could not be verified."}, status=404)
        return Response({"valid": ticket.status == Ticket.Status.VALID, "status": ticket.status, "ticket_id": str(ticket.id), "event_name": ticket.event.title})


class AdminTicketsView(APIView):
    permission_classes = (IsAuthenticated, IsAdministrator)

    def get(self, request):
        tickets = Ticket.objects.select_related("event", "user", "order").annotate(
            check_in_exists=Exists(TicketCheckIn.objects.filter(ticket_id=OuterRef("pk")))
        ).order_by("-created_at", "-id")
        ticket_stats = {
            "total": Ticket.objects.count(),
            "valid": Ticket.objects.filter(status=Ticket.Status.VALID).count(),
            "cancelled": Ticket.objects.filter(status=Ticket.Status.CANCELLED).count(),
        }
        paginator = Paginator(tickets, 8)
        page = paginator.get_page(max(1, int(request.query_params.get("page", 1) or 1)))
        return Response({"tickets": AdminTicketSerializer(page.object_list, many=True, context={"request": request}).data, "total": paginator.count, "page": page.number, "page_size": 8, "page_count": paginator.num_pages, "statistics": ticket_stats})
