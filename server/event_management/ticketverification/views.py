import re
from urllib.parse import parse_qs, urlparse

from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from event.models import Event
from event.serializers import EventSerializer
from ticket.models import Ticket
from ticket.serializers import TicketSerializer
from .models import TicketCheckIn


def organizer_only(request):
    return request.user.role == request.user.Role.ORGANIZER


def ticket_id_from_payload(payload):
    value = str(payload or "").strip()
    match = re.search(r"/tickets/([0-9a-fA-F-]{36})/verify", value)
    return match.group(1) if match else (value if re.fullmatch(r"[0-9a-fA-F-]{36}", value) else None)


def token_from_payload(payload):
    value = str(payload or "").strip()
    parsed = urlparse(value)
    return parse_qs(parsed.query).get("token", [""])[0]


def ticket_result(ticket, request):
    paid = ticket.order.status == "PAID"
    if not paid:
        verification_status = "PAYMENT_PENDING"
    elif ticket.status == Ticket.Status.CANCELLED:
        verification_status = "CANCELLED"
    elif ticket.status == Ticket.Status.USED:
        verification_status = "ALREADY_CHECKED_IN"
    else:
        verification_status = "VALID"
    return {
        "ticket": TicketSerializer(ticket, context={"request": request}).data,
        "verification_status": verification_status,
        "can_approve": verification_status == "VALID",
    }


class OrganizerVerificationEventsView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        if not organizer_only(request):
            return Response({"detail": "Only organizers can scan tickets."}, status=403)
        now = timezone.localtime()
        current_events = Event.objects.filter(
            organizer=request.user,
            status=Event.Status.APPROVED,
        ).filter(
            # Include upcoming events and events currently in progress.
            end_date__gt=now.date()
        ).order_by("start_date", "start_time")
        today_events = Event.objects.filter(
            organizer=request.user,
            status=Event.Status.APPROVED,
            start_date=now.date(),
            end_time__gte=now.time(),
        )
        events = (current_events | today_events).distinct().order_by("start_date", "start_time")
        return Response({"events": EventSerializer(events, many=True, context={"request": request}).data})


class VerifyOrganizerTicketView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request, event_id):
        if not organizer_only(request):
            return Response({"detail": "Only organizers can verify tickets."}, status=403)
        event = get_object_or_404(Event, id=event_id, organizer=request.user)
        ticket_id = ticket_id_from_payload(request.data.get("payload") or request.data.get("ticket_id"))
        token = str(request.data.get("token") or token_from_payload(request.data.get("payload")) or "").strip()
        if not ticket_id:
            return Response({"detail": "The QR code does not contain a valid ticket identifier.", "verification_status": "INVALID"}, status=400)
        ticket = Ticket.objects.select_related("event", "user", "order").filter(id=ticket_id, event=event).first()
        if ticket is None or not token or not __import__("secrets").compare_digest(token, ticket.verification_token):
            return Response({"detail": "This ticket is invalid for the selected event.", "verification_status": "INVALID"}, status=404)
        result = ticket_result(ticket, request)
        if event.status != Event.Status.APPROVED:
            result = {**result, "verification_status": "INVALID", "can_approve": False}
        return Response(result)


class ApproveOrganizerTicketView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request, event_id, ticket_id):
        if not organizer_only(request):
            return Response({"detail": "Only organizers can approve entry."}, status=403)
        with transaction.atomic():
            ticket = Ticket.objects.select_for_update().select_related("event", "user", "order").filter(id=ticket_id, event_id=event_id, event__organizer=request.user).first()
            if ticket is None:
                return Response({"detail": "Ticket not found for this event."}, status=404)
            result = ticket_result(ticket, request)
            if ticket.event.status != Event.Status.APPROVED:
                result = {**result, "verification_status": "INVALID", "can_approve": False}
            if not result["can_approve"]:
                return Response({"detail": "This ticket is not eligible for entry.", **result}, status=400)
            checked_in_at = timezone.now()
            booking_tickets = list(Ticket.objects.select_for_update().filter(
                order_id=ticket.order_id, event_id=event_id, status=Ticket.Status.VALID,
            ))
            for booking_ticket in booking_tickets:
                TicketCheckIn.objects.get_or_create(
                    ticket=booking_ticket,
                    defaults={"organizer": request.user, "checked_in_at": checked_in_at},
                )
            Ticket.objects.filter(
                order_id=ticket.order_id, event_id=event_id, status=Ticket.Status.VALID,
            ).update(status=Ticket.Status.USED, used_at=checked_in_at)
            ticket.refresh_from_db()
        return Response({"detail": "Entry approved successfully.", **ticket_result(ticket, request)})


class RejectOrganizerTicketView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request, event_id, ticket_id):
        if not organizer_only(request):
            return Response({"detail": "Only organizers can reject entry."}, status=403)
        ticket = Ticket.objects.select_related("event", "user", "order").filter(id=ticket_id, event_id=event_id, event__organizer=request.user).first()
        if ticket is None:
            return Response({"detail": "Ticket not found for this event."}, status=404)
        # There is no persistent rejection field in the existing ticket model; rejecting
        # entry therefore leaves the paid ticket unchanged and only returns the decision.
        return Response({"detail": "Entry rejected. The ticket remains unchanged.", **ticket_result(ticket, request)})
