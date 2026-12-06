from django.utils import timezone
from datetime import timedelta
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from routing.models import RouteCalculation
from .serializers import WeatherForecastSerializer
from .services import WeatherService, WeatherServiceError


class WeatherForecastView(APIView):
    def post(self, request):
        serializer = WeatherForecastSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        target_times = data.get("timestamps")
        if not target_times:
            hours = data.get("forecast_hours", 0)
            target_times = [timezone.now() + timedelta(hours=hours)]

        try:
            forecast = WeatherService().get_forecast(
                data["latitude"], data["longitude"], target_times
            )
        except WeatherServiceError as exc:
            return Response({
                "success": False,
                "error": {"code": "WEATHER_UNAVAILABLE", "message": str(exc)}
            }, status=status.HTTP_502_BAD_GATEWAY)
        normalized_forecast = []
        service = WeatherService()
        if isinstance(forecast, list):
            for item in forecast:
                if item.get("forecast_available"):
                    wind_risk = service.classify_wind(item.get("wind_speed_mph"))
                    rain_risk = service.classify_rain(item.get("rain_in_per_hour"))
                    snow_risk = service.classify_snow(item.get("snow_in_per_hour"))
                    item["risk"] = service.combined_risk(wind_risk, rain_risk, snow_risk)
                else:
                    item["risk"] = None
                normalized_forecast = normalized_forecast + [item]
        else:
            normalized_forecast = forecast
        return Response({
            "success": True,
            "latitude": data["latitude"],
            "longitude": data["longitude"],
            "forecast": normalized_forecast,
        })


class WeatherCheckpointListView(APIView):
    def get(self, request):
        route_id = request.query_params.get("route_id")
        latest = RouteCalculation.objects.first()
        checkpoints = []
        if latest:
            for route in latest.response_data.get("routes", []):
                if route_id and route["id"] != route_id:
                    continue
                checkpoints.extend(route.get("checkpoints", []))
        return Response({"success": True, "count": len(checkpoints), "checkpoints": checkpoints})
