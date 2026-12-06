from rest_framework import serializers


class WeatherForecastSerializer(serializers.Serializer):
    latitude = serializers.FloatField(min_value=-90, max_value=90)
    longitude = serializers.FloatField(min_value=-180, max_value=180)
    timestamps = serializers.ListField(
        child=serializers.DateTimeField(), required=False
    )
    forecast_hours = serializers.IntegerField(required=False, min_value=0, max_value=48)
