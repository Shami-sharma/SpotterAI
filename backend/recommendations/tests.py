from django.test import SimpleTestCase

from recommendations.services import RecommendationService


def route(route_id, severe, high, average, duration, no_travel=0):
    return {
        "id": route_id,
        "name": route_id,
        "duration_minutes": duration,
        "distance_miles": 100,
        "statistics": {
            "severe_miles": severe,
            "high_miles": high,
            "average_risk_score": average,
            "no_travel_miles": no_travel,
        },
    }


class RecommendationTests(SimpleTestCase):
    def test_ranking_priority(self):
        result = RecommendationService().rank([
            route("long", 1, 0, 1.0, 500),
            route("short", 0, 5, 1.5, 300),
        ])
        self.assertEqual(result["route_id"], "short")

    def test_safe_route_is_preferred_over_no_travel(self):
        result = RecommendationService().rank([
            route("no-travel", 0, 0, 0, 100, no_travel=10),
            route("safe", 0, 1, 1, 200),
        ])
        self.assertEqual(result["route_id"], "safe")

    def test_all_no_travel_returns_warning(self):
        result = RecommendationService().rank([
            route("a", 0, 0, 0, 100, no_travel=10),
            route("b", 0, 0, 0, 120, no_travel=5),
        ])
        self.assertTrue(result["all_routes_have_no_travel"])
