from django.test import SimpleTestCase
from rest_framework.test import APITestCase
from unittest.mock import patch
from datetime import datetime, timezone

from weather.services import WeatherService, WeatherServiceError


class WeatherRiskTests(SimpleTestCase):
    def setUp(self):
        self.weather = WeatherService()

    def test_wind_threshold_boundaries(self):
        cases = [(24.9, "LOW"), (25, "MODERATE"), (34.9, "MODERATE"),
                 (35, "HIGH"), (44.9, "HIGH"), (45, "SEVERE"),
                 (54.9, "SEVERE"), (55, "NO_TRAVEL")]
        for value, expected in cases:
            self.assertEqual(self.weather.classify_wind(value), expected)

    def test_rain_threshold_boundaries(self):
        cases = [(0.099, "LOW"), (0.10, "MODERATE"), (0.25, "MODERATE"),
                 (0.251, "HIGH"), (0.50, "HIGH"), (0.501, "SEVERE"),
                 (1.0, "SEVERE"), (1.001, "NO_TRAVEL")]
        for value, expected in cases:
            self.assertEqual(self.weather.classify_rain(value), expected)

    def test_snow_threshold_boundaries(self):
        cases = [(0.499, "LOW"), (0.5, "MODERATE"), (1.0, "MODERATE"),
                 (1.001, "HIGH"), (2.0, "HIGH"), (2.001, "SEVERE"),
                 (3.0, "SEVERE"), (3.001, "NO_TRAVEL")]
        for value, expected in cases:
            self.assertEqual(self.weather.classify_snow(value), expected)

    def test_load_rules_never_reduce_risk(self):
        self.assertEqual(self.weather.apply_load_rule("LOW", 55, 10000), "NO_TRAVEL")
        self.assertEqual(self.weather.apply_load_rule("LOW", 50, 30001), "NO_TRAVEL")
        self.assertEqual(self.weather.apply_load_rule("LOW", 40, 40001), "SEVERE")
        self.assertEqual(self.weather.apply_load_rule("SEVERE", 40, 40001), "SEVERE")

    def test_combined_risk_uses_highest_category(self):
        self.assertEqual(self.weather.combined_risk("LOW", "HIGH", "MODERATE"), "HIGH")

    def test_parse_forecast_uses_closest_hour(self):
        data = {
            "hourly": {
                "time": ["2026-12-06T10:00", "2026-12-06T11:00"],
                "wind_speed_10m": [20, 30],
                "precipitation": [0.05, 0.2],
                "snowfall": [0, 0],
                "temperature_2m": [40, 42],
            }
        }
        target = datetime(2026, 12, 6, 10, 40, tzinfo=timezone.utc)
        result = self.weather.parse_forecast(data, [target])[0]
        self.assertTrue(result["forecast_available"])
        self.assertEqual(result["wind_speed_mph"], 30)

    def test_parse_forecast_marks_missing_risk_metric_unavailable(self):
        data = {
            "hourly": {
                "time": ["2026-12-06T10:00"],
                "wind_speed_10m": [20],
                "precipitation": [None],
                "snowfall": [0],
                "temperature_2m": [40],
            }
        }
        target = datetime(2026, 12, 6, 10, 0, tzinfo=timezone.utc)
        result = self.weather.parse_forecast(data, [target])[0]
        self.assertFalse(result["forecast_available"])
        self.assertIsNone(result["rain_in_per_hour"])


class WeatherAPITests(APITestCase):
    @patch("weather.services.WeatherService._get")
    def test_forecast_endpoint_uses_mock_provider(self, mock_get):
        mock_get.return_value = {
            "hourly": {
                "time": ["2026-12-06T10:00"],
                "wind_speed_10m": [20],
                "precipitation": [0.05],
                "snowfall": [0],
                "temperature_2m": [40],
            }
        }
        response = self.client.post("/api/weather/forecast/", {
            "latitude": 40.7,
            "longitude": -74,
            "forecast_hours": 1,
        }, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.data["success"])

    @patch("weather.services.WeatherService._get")
    def test_provider_failure_returns_bad_gateway(self, mock_get):
        mock_get.side_effect = WeatherServiceError("Weather provider unavailable")
        response = self.client.post("/api/weather/forecast/", {
            "latitude": 40.7,
            "longitude": -74,
            "forecast_hours": 1,
        }, format="json")
        self.assertEqual(response.status_code, 502)
