from django.db import models


class RouteCalculation(models.Model):
    origin = models.CharField(max_length=255)
    destination = models.CharField(max_length=255)
    departure_datetime = models.DateTimeField()
    truck_load_lbs = models.PositiveIntegerField()
    checkpoint_spacing_miles = models.PositiveIntegerField(default=25)
    response_data = models.JSONField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.origin} to {self.destination}"
