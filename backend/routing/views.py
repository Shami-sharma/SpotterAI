from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import RouteCalculation
from .serializers import RouteInputSerializer
from .services import ExternalAPIError, RouteGenerationService


class RouteGenerateView(APIView):
    def post(self, request):
        serializer = RouteInputSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        try:
            routes = RouteGenerationService().generate(
                data["origin"],
                data["destination"],
                data["departure_datetime"],
                data["load_weight_lbs"],
                data["checkpoint_spacing_miles"],
            )
        except ExternalAPIError as exc:
            return Response(
                {"success": False, "error": {"code": "PROVIDER_UNAVAILABLE", "message": str(exc)}},
                status=status.HTTP_502_BAD_GATEWAY,
            )

        from recommendations.services import RecommendationService

        recommendation = RecommendationService().rank(routes)
        response_data = {"success": True, "routes": routes, "recommendation": recommendation}
        RouteCalculation.objects.create(
            origin=data["origin"],
            destination=data["destination"],
            departure_datetime=data["departure_datetime"],
            truck_load_lbs=int(data["load_weight_lbs"]),
            checkpoint_spacing_miles=data["checkpoint_spacing_miles"],
            response_data=response_data,
        )
        return Response(response_data, status=status.HTTP_200_OK)


class RouteListView(APIView):
    def get(self, request):
        calculations = RouteCalculation.objects.all()[:50]
        return Response({
            "success": True,
            "results": [
                {
                    "id": calculation.id,
                    "origin": calculation.origin,
                    "destination": calculation.destination,
                    "departure_datetime": calculation.departure_datetime.isoformat(),
                    "truck_load_lbs": calculation.truck_load_lbs,
                    "created_at": calculation.created_at.isoformat(),
                    "route_count": len(calculation.response_data.get("routes", [])),
                }
                for calculation in calculations
            ],
        })


class RouteDetailView(APIView):
    def get(self, request, pk):
        try:
            calculation = RouteCalculation.objects.get(pk=pk)
        except RouteCalculation.DoesNotExist:
            return Response({"success": False, "error": "Route calculation not found."},
                            status=status.HTTP_404_NOT_FOUND)
        response_data = dict(calculation.response_data)
        response_data["success"] = True
        response_data["calculation_id"] = calculation.id
        return Response(response_data)
