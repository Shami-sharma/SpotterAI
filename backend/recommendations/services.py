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

        ranked = sorted(routes, key=lambda route: (
            1 if has_no_travel(route) else 0,
            float(route.get("statistics", {}).get("severe_miles", 0) or 0),
            float(route.get("statistics", {}).get("high_miles", 0) or 0),
            float(route.get("statistics", {}).get("average_risk_score", 0) or 0),
            float(route.get("duration_minutes", 0) or 0),
        ))

        safe_routes = [route for route in ranked if not has_no_travel(route)]
        all_have_no_travel = not safe_routes
        recommended = safe_routes[0] if safe_routes else ranked[0]

        rankings = [{
            "rank": index,
            "route_id": route["id"],
            "route_name": route.get("name", route["id"]),
            "contains_no_travel": has_no_travel(route),
            "severe_miles": route.get("statistics", {}).get("severe_miles", 0),
            "high_miles": route.get("statistics", {}).get("high_miles", 0),
            "average_risk_score": route.get("statistics", {}).get("average_risk_score", 0),
            "duration_minutes": route.get("duration_minutes", 0),
        } for index, route in enumerate(ranked, start=1)]

        warnings = []
        no_travel_routes = [route["id"] for route in ranked if has_no_travel(route)]
        if no_travel_routes:
            warnings.append(
                "All routes contain No Travel segments."
                if all_have_no_travel
                else "No Travel routes are excluded from recommendation."
            )

        reason = (
            "All routes contain No Travel segments; no route is considered safe."
            if all_have_no_travel
            else "Lowest severe exposure, then high-risk exposure, average risk, and travel time."
        )

        return {
            "route_id": recommended["id"],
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
