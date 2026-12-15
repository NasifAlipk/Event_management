from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import User
from accounts.permissions import IsAdministrator
from accounts.serializers import UserSerializer

class AdminProfileView(APIView):
    permission_classes = (IsAuthenticated, IsAdministrator)
    def get(self, request):
        return Response({"user": UserSerializer(request.user).data})

    def patch(self, request):
        user = request.user
        for field in ('username', 'first_name', 'last_name', 'profile_picture'):
            if field in request.data:
                setattr(user, field, request.data[field])
        user.save()
        return Response({"user": UserSerializer(user).data})

class AdminOverviewView(APIView):
    permission_classes = (IsAuthenticated, IsAdministrator)
    def get(self, request):
        return Response({"users": User.objects.count(), "organizers": User.objects.filter(role=User.Role.ORGANIZER).count(), "admins": User.objects.filter(role=User.Role.ADMIN).count()})

class AdminUsersView(APIView):
    permission_classes = (IsAuthenticated, IsAdministrator)

    def get(self, request):
        users = User.objects.order_by("-last_login", "-date_joined")
        return Response({"users": UserSerializer(users, many=True).data})

class AdminCustomersView(AdminUsersView):
    def get(self, request):
        users = User.objects.filter(role=User.Role.USER).order_by("-last_login", "-date_joined")
        page_size = 9
        try:
            page = max(int(request.query_params.get("page", 1)), 1)
        except (TypeError, ValueError):
            page = 1
        total = users.count()
        total_pages = max((total + page_size - 1) // page_size, 1)
        page = min(page, total_pages)
        page_users = users[(page - 1) * page_size:page * page_size]
        return Response({
            "users": UserSerializer(page_users, many=True).data,
            "count": total,
            "page": page,
            "page_size": page_size,
            "total_pages": total_pages,
            "next": page < total_pages,
            "previous": page > 1,
        })



