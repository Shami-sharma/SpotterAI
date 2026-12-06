from django.urls import path
from .views import RankRecommendationsView

urlpatterns = [
    path("rank/", RankRecommendationsView.as_view()),
]
