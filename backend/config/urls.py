from django.contrib import admin
from django.urls import include, path
from rest_framework.decorators import api_view
from rest_framework.response import Response


@api_view(["GET"])
def health(request):
    return Response({"success": True, "status": "healthy", "service": "Spotter AI Backend"})


urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/health/", health),
    path("api/routes/", include("routing.urls")),
    path("api/weather/", include("weather.urls")),
    path("api/recommendations/", include("recommendations.urls")), 
]
