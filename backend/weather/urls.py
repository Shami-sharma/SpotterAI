from django.urls import path
from .views import WeatherForecastView, WeatherCheckpointListView

urlpatterns = [
    path("forecast/", WeatherForecastView.as_view()),
    path("checkpoints/", WeatherCheckpointListView.as_view()),
]
