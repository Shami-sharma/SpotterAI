from rest_framework.response import Response
from rest_framework.views import APIView

from .serializers import RankRoutesSerializer
from .services import RecommendationService


class RankRecommendationsView(APIView):
    def post(self, request):
        serializer = RankRoutesSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        result = RecommendationService().rank(serializer.validated_data["routes"])
        return Response({"success": True, "recommendation": result})
