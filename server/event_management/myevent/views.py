from django.core.paginator import Paginator
from django.db.models import Q
from django.utils import timezone
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from event.models import Event
from event.serializers import EventSerializer


class MyEventsView(APIView):
    permission_classes = (IsAuthenticated,)
    page_size = 8

    def get(self, request):
        if request.user.role != request.user.Role.ORGANIZER:
            return Response({"detail": "Only organizers can view organizer events."}, status=403)

        events = Event.objects.filter(organizer=request.user).order_by("-created_at", "-id")
        now = timezone.localtime()
        completed_filter = Q(start_date__lt=now.date()) | Q(
            start_date=now.date(), start_time__lte=now.time()
        )
        completed = events.filter(completed_filter).exclude(status=Event.Status.CANCELLED).count()

        try:
            requested_page = max(1, int(request.query_params.get("page", 1)))
        except (TypeError, ValueError):
            return Response({"detail": "page must be a positive integer."}, status=400)
        paginator = Paginator(events, self.page_size)
        page = paginator.get_page(requested_page)
        return Response({
            "events": EventSerializer(page.object_list, many=True, context={"request": request}).data,
            "organized_events": events.count(),
            "completed_events": completed,
            "total": paginator.count,
            "page": page.number,
            "page_size": self.page_size,
            "page_count": paginator.num_pages,
        })
