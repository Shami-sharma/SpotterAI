from django.db import models


class WeatherCheckpoint(models.Model):
    route_calculation = models.ForeignKey(
        "routing.RouteCalculation", null=True, blank=True,
        on_delete=models.CASCADE, related_name="weather_checkpoints"
    )
    route_id = models.CharField(max_length=64)
    latitude = models.FloatField()
    longitude = models.FloatField()
    distance_miles = models.FloatField()
    estimated_arrival_time = models.DateTimeField()
    forecast_timestamp = models.DateTimeField(null=True, blank=True)
    wind_mph = models.FloatField(null=True)
    rain_in_per_hour = models.FloatField(null=True)
    snow_in_per_hour = models.FloatField(null=True)
    temperature_f = models.FloatField(null=True)
    risk = models.CharField(max_length=16)
    forecast_available = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
