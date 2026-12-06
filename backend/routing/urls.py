from django.urls import path
from .views import RouteGenerateView, RouteListView, RouteDetailView

urlpatterns = [
    path("generate/", RouteGenerateView.as_view()),
    path("", RouteListView.as_view()),
    path("<int:pk>/", RouteDetailView.as_view()),
]
