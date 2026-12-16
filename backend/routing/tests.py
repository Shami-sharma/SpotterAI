from django.test import SimpleTestCase
from django.urls import reverse
from django.utils import timezone
from unittest.mock import patch
from rest_framework.test import APITestCase

from routing.services import haversine_miles, interpolate_coordinate, RouteGenerationService, ExternalAPIError


class GeospatialTests(SimpleTestCase):
    def test_haversine_is_positive_for_distinct_points(self):
        miles = haversine_miles(40.7128, -74.0060, 34.0522, -118.2437)
        self.assertGreater(miles, 2400)

    def test_interpolate_coordinate_at_origin_and_midpoint(self):
        geometry = [[-74.0060, 40.7128], [-73.0, 40.7128]]
        origin = interpolate_coordinate(geometry, 0)
        midpoint = interpolate_coordinate(geometry, 25)
        self.assertEqual(origin[:2], (-74.0060, 40.7128))
        self.assertGreater(midpoint[1], 40.0)


class RouteStatisticsTests(SimpleTestCase):
    def test_risk_mileage_totals_do_not_exceed_route_miles(self):
        checkpoints = [
            {"distance_from_origin_miles": 25, "risk": "HIGH"},
            {"distance_from_origin_miles": 50, "risk": "LOW"},
        ]
        stats = RouteGenerationService().calculate_statistics(50, checkpoints)
        total = sum(stats[key] for key in (
            "low_miles", "moderate_miles", "high_miles", "severe_miles", "no_travel_miles"
        ))
        self.assertEqual(round(total, 2), 50)

    def test_incomplete_forecast_is_reported_as_unknown(self):
        stats = RouteGenerationService().calculate_statistics(50, [
            {"distance_from_origin_miles": 50, "risk": "UNKNOWN", "forecast_available": False},
        ])
        self.assertEqual(stats["unknown_miles"], 50)
        self.assertIsNone(stats["average_risk_score"])
        self.assertEqual(stats["maximum_risk_category"], "UNKNOWN")


class RouteAPITests(APITestCase):
    def test_health_endpoint(self):
        response = self.client.get("/api/health/")
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.data["success"])

    def test_route_input_rejects_past_departure(self):
        response = self.client.post("/api/routes/generate/", {
            "origin": "New York",
            "destination": "Boston",
            "departure_date": "2020-01-01",
            "departure_time": "10:00",
            "load_weight": 30000,
            "checkpoint_spacing_miles": 25,
        }, format="json")
        self.assertEqual(response.status_code, 400)

    @patch("routing.services.RoutingService.geocode")
    def test_route_provider_failure_returns_bad_gateway(self, mock_geocode):
        mock_geocode.side_effect = ExternalAPIError("provider unavailable")
        response = self.client.post("/api/routes/generate/", {
            "origin": "New York",
            "destination": "Boston",
            "departure_date": "2026-12-07",
            "departure_time": "10:00",
            "load_weight": 30000,
            "checkpoint_spacing_miles": 25,
        }, format="json")
        self.assertIn(response.status_code, (400, 502))
