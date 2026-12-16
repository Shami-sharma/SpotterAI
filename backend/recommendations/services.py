class RecommendationService:
    RISK_SCORE = {"LOW": 0, "MODERATE": 1, "HIGH": 2, "SEVERE": 3, "NO_TRAVEL": 4}

    def rank(self, routes):
        if not routes:
            raise ValueError("At least one route is required.")

        def has_no_travel(route):
            statistics = route.get("statistics", {})
            checkpoints = route.get("checkpoints", [])
            return (
                float(statistics.get("no_travel_miles", 0) or 0) > 0
                or any(checkpoint.get("risk") == "NO_TRAVEL" for checkpoint in checkpoints)
                or route.get("safety_status") == "NO_TRAVEL"
            )

        def has_complete_forecast(route):
            statistics = route.get("statistics", {})
            checkpoints = route.get("checkpoints", [])
            return (
                float(statistics.get("unknown_miles", 0) or 0) == 0
                and all(checkpoint.get("forecast_available", True) for checkpoint in checkpoints)
                and not any(checkpoint.get("risk") == "UNKNOWN" for checkpoint in checkpoints)
            )

        ranked = sorted(routes, key=lambda route: (
            0 if has_complete_forecast(route) else 1,
            1 if has_no_travel(route) else 0,
            float(route.get("statistics", {}).get("severe_miles", 0) or 0),
            float(route.get("statistics", {}).get("high_miles", 0) or 0),
            float(route.get("statistics", {}).get("average_risk_score", 0) or 0),
            float(route.get("duration_minutes", 0) or 0),
        ))

        complete_routes = [route for route in ranked if has_complete_forecast(route)]
        safe_routes = [route for route in complete_routes if not has_no_travel(route)]
        all_have_no_travel = bool(complete_routes) and not safe_routes
        recommended = safe_routes[0] if safe_routes else complete_routes[0] if complete_routes else None

        rankings = [{
            "rank": index,
            "route_id": route["id"],
            "route_name": route.get("name", route["id"]),
            "forecast_complete": has_complete_forecast(route),
            "contains_no_travel": has_no_travel(route),
            "severe_miles": route.get("statistics", {}).get("severe_miles", 0),
            "high_miles": route.get("statistics", {}).get("high_miles", 0),
            "average_risk_score": route.get("statistics", {}).get("average_risk_score", 0),
            "duration_minutes": route.get("duration_minutes", 0),
        } for index, route in enumerate(ranked, start=1)]

        warnings = []
        incomplete_routes = [route["id"] for route in ranked if not has_complete_forecast(route)]
        no_travel_routes = [route["id"] for route in complete_routes if has_no_travel(route)]
        if incomplete_routes:
            warnings.append(
                "No routes have complete forecast data; recommendation withheld."
                if not complete_routes
                else "Routes with incomplete forecast data are excluded from recommendation."
            )
        if no_travel_routes:
            warnings.append(
                "All fully forecasted routes contain No Travel segments."
                if all_have_no_travel
                else "No Travel routes are excluded from recommendation."
            )

        if not complete_routes:
            reason = "No route has complete forecast data; no route is recommended."
        elif all_have_no_travel:
            reason = "All fully forecasted routes contain No Travel segments; no route is considered safe."
        else:
            reason = "Lowest severe exposure, then high-risk exposure, average risk, and travel time."

        return {
            "route_id": recommended["id"] if recommended else None,
            "reason": reason,
            "rankings": rankings,
            "safety_warnings": warnings,
            "comparison_statistics": [
                {
                    "route_id": route["id"],
                    "distance_miles": route.get("distance_miles", 0),
                    "duration_minutes": route.get("duration_minutes", 0),
                    "statistics": route.get("statistics", {}),
                }
                for route in ranked
            ],
            "all_routes_have_no_travel": all_have_no_travel,
        }
