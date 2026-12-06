from rest_framework import serializers
from django.utils import timezone
from datetime import datetime, timedelta


class RouteInputSerializer(serializers.Serializer):
    origin = serializers.CharField(max_length=255, trim_whitespace=True)
    destination = serializers.CharField(max_length=255, trim_whitespace=True)
    departure_date = serializers.DateField()
    departure_time = serializers.TimeField()
    load_weight = serializers.FloatField(min_value=1, max_value=100000)
    checkpoint_spacing_miles = serializers.IntegerField(
        required=False, min_value=1, max_value=50, default=25
    )

    def validate(self, attrs):
        origin = attrs["origin"]
        destination = attrs["destination"]
        if origin.lower() == destination.lower():
            raise serializers.ValidationError("Origin and destination must be different.")

        departure = datetime.combine(attrs["departure_date"], attrs["departure_time"])
        departure = timezone.make_aware(departure, timezone.get_current_timezone())
        now = timezone.now()
        if departure < now - timedelta(minutes=5):
            raise serializers.ValidationError("Departure time cannot be in the past.")
        if departure > now + timedelta(hours=48):
            raise serializers.ValidationError("Departure time must be within the 48-hour forecast range.")
        attrs["departure_datetime"] = departure
        attrs["load_weight_lbs"] = attrs["load_weight"]
        attrs["checkpoint_spacing_miles"] = attrs.get("checkpoint_spacing_miles", 25)
        if attrs["checkpoint_spacing_miles"] not in (10, 25, 50):
            raise serializers.ValidationError(
                {"checkpoint_spacing_miles": "Spacing must be 10, 25, or 50 miles."}
            )
        return attrs
