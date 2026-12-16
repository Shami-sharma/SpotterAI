import math
import os
import logging
from datetime import timedelta
from typing import Iterable

import requests

from weather.services import WeatherService

logger = logging.getLogger(__name__)


class ExternalAPIError(RuntimeError):
    pass


def haversine_miles(lat1, lon1, lat2, lon2):
    radius_miles = 3958.7613
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2) ** 2
    return 2 * radius_miles * math.asin(min(1.0, math.sqrt(a)))


def route_distance_miles(coordinates):
    if not coordinates or len(coordinates) < 2:
        return 0.0
    total = 0.0
    for (lon1, lat1), (lon2, lat2) in zip(coordinates, coordinates[1:]):
        total += haversine_miles(lat1, lon1, lat2, lon2)
    return total


def interpolate_coordinate(coordinates, target_miles):
    if not coordinates:
        return None
    if target_miles <= 0:
        return coordinates[0][0], coordinates[0][1], 0.0

    cumulative = 0.0
    for (lon1, lat1), (lon2, lat2) in zip(coordinates, coordinates[1:]):
        segment = haversine_miles(lat1, lon1, lat2, lon2)
        if cumulative + segment >= target_miles:
            fraction = 0 if segment == 0 else (target_miles - cumulative) / segment
            lat = lat1 + (lat2 - lat1) * fraction
            lon = lon1 + (lon2 - lon1) * fraction
            return lon, lat, target_miles
        cumulative += segment
    lon, lat = coordinates[-1]
    return lon, lat, cumulative


def _request_json(url, params=None, headers=None):
    base_timeout = float(os.getenv("EXTERNAL_API_TIMEOUT_SECONDS", "12"))
    attempts = int(os.getenv("EXTERNAL_API_RETRY_ATTEMPTS", "2"))
    last_error = None
    for attempt in range(attempts):
        try:
            response = requests.get(
                url,
                params=params,
                headers=headers,
                timeout=base_timeout,
            )
            response.raise_for_status()
            return response.json()
        except requests.RequestException as exc:
            last_error = exc
            logger.warning("External API attempt %s failed: %s", attempt + 1, type(exc).__name__)
    raise ExternalAPIError(f"External provider is unavailable: {type(last_error).__name__}")


class RoutingService:
    def __init__(self):
        self.routing_url = os.getenv("ROUTING_PROVIDER_URL", "https://router.project-osrm.org").rstrip("/")
        self.geocoder_url = os.getenv(
            "GEOCODER_PROVIDER_URL", "https://nominatim.openstreetmap.org"
        ).rstrip("/")

    def geocode(self, query):
        try:
            data = _request_json(
                f"{self.geocoder_url}/search",
                params={"q": query, "format": "json", "limit": 1},
                headers={"User-Agent": os.getenv("GEOCODER_USER_AGENT", "SpotterAI/1.0")},
            )
        except ExternalAPIError as exc:
            raise ExternalAPIError(f"Geocoding failed for '{query}': {exc}") from exc
        if not data:
            raise ExternalAPIError(f"No geocoding result found for '{query}'.")
        return float(data[0]["lon"]), float(data[0]["lat"])

    def get_routes(self, origin, destination):
        origin_lon, origin_lat = origin
        destination_lon, destination_lat = destination
        coordinates = f"{origin_lon},{origin_lat};{destination_lon},{destination_lat}"
        data = _request_json(
            f"{self.routing_url}/route/v1/driving/{coordinates}",
            params={
                "alternatives": "true",
                "steps": "false",
                "geometries": "geojson",
                "overview": "full",
            },
        )
        if data.get("code") != "Ok" or not data.get("routes"):
            raise ExternalAPIError("Routing provider returned no usable routes.")

        return data["routes"][:3]


class RouteGenerationService:
    RISK_SCORE = {"LOW": 0, "MODERATE": 1, "HIGH": 2, "SEVERE": 3, "NO_TRAVEL": 4}

    def generate(self, origin, destination, departure_datetime, load_lbs, spacing_miles=25):
        routing = RoutingService()
        origin_point = routing.geocode(origin)
        destination_point = routing.geocode(destination)
        provider_routes = routing.get_routes(origin_point, destination_point)

        weather = WeatherService()
        routes = []
        for index, provider_route in enumerate(provider_routes, start=1):
            geometry = provider_route.get("geometry", {}).get("coordinates")
            if not geometry:
                continue

            provider_meters = float(provider_route.get("distance", route_distance_miles(geometry) * 1609.344))
            provider_seconds = float(provider_route.get("duration", 0))
            distance_miles = provider_meters / 1609.344
            duration_minutes = provider_seconds / 60
            route_id = f"route_{index}"
            checkpoints = self._build_checkpoints(
                route_id, geometry, distance_miles, duration_minutes,
                departure_datetime, load_lbs, spacing_miles, weather,
            )
            statistics = self.calculate_statistics(distance_miles, checkpoints)
            eta = departure_datetime + timedelta(minutes=duration_minutes)
            safety_status = statistics["maximum_risk_category"]

            routes.append({
                "id": route_id,
                "name": f"Route {chr(64 + index)}",
                "distance_miles": round(distance_miles, 2),
                "duration_minutes": round(duration_minutes, 1),
                "eta": eta.isoformat(),
                "geometry": geometry,
                "checkpoints": checkpoints,
                "statistics": statistics,
                "safety_status": safety_status,
            })

        if not routes:
            raise ExternalAPIError("The routing provider returned no route geometry.")
        return routes

    def _build_checkpoints(self, route_id, geometry, distance_miles, duration_minutes,
                           departure_datetime, load_lbs, spacing_miles, weather):
        if distance_miles <= 0:
            return []

        distances = list(range(spacing_miles, int(distance_miles), spacing_miles))
        if not distances or abs(distance_miles - distances[-1]) > 0.1:
            distances.append(distance_miles)

        checkpoints = []
        for index, checkpoint_distance in enumerate(distances, start=1):
            lon, lat, actual_distance = interpolate_coordinate(geometry, checkpoint_distance)
            progress = actual_distance / distance_miles if distance_miles else 0
            arrival = departure_datetime + timedelta(minutes=duration_minutes * progress)
            weather_value = weather.get_forecast_for_coordinate(lat, lon, arrival)

            wind = weather_value.get("wind_speed_mph")
            rain = weather_value.get("rain_in_per_hour")
            snow = weather_value.get("snow_in_per_hour")
            forecast_available = weather_value.get("forecast_available", False)
            wind_risk = weather.classify_wind(wind)
            rain_risk = weather.classify_rain(rain)
            snow_risk = weather.classify_snow(snow)
            risk = (
                weather.combined_risk(wind_risk, rain_risk, snow_risk)
                if forecast_available
                else "UNKNOWN"
            )
            risk = weather.apply_load_rule(risk, wind, load_lbs)

            checkpoints.append({
                "id": f"{route_id}_checkpoint_{index}",
                "route_id": route_id,
                "name": f"Checkpoint {index}",
                "latitude": lat,
                "longitude": lon,
                "distance_from_origin_miles": round(actual_distance, 2),
                "estimated_arrival_time": arrival.isoformat(),
                "miles": round(actual_distance, 2),
                "coordinates": [lat, lon],
                "wind_mph": wind,
                "rain_in_per_hour": rain,
                "snow_in_per_hour": snow,
                "temperature_f": weather_value.get("temperature_f"),
                "forecast_available": forecast_available,
                "forecast_timestamp": weather_value.get("timestamp"),
                "wind_risk": wind_risk,
                "rain_risk": rain_risk,
                "snow_risk": snow_risk,
                "risk": risk,
                "summary": "Forecast unavailable." if not forecast_available else f"{risk} weather risk",
            })
        return checkpoints

    def calculate_statistics(self, total_distance_miles, checkpoints):
        totals = {key: 0.0 for key in ("LOW", "MODERATE", "HIGH", "SEVERE", "NO_TRAVEL", "UNKNOWN")}
        previous = 0.0
        unknown_miles = 0.0
        for checkpoint in checkpoints:
            distance = checkpoint["distance_from_origin_miles"]
            segment = max(0.0, distance - previous)
            risk = checkpoint["risk"]
            if not checkpoint.get("forecast_available", True):
                unknown_miles += segment
            totals[risk] += segment
            previous = distance

        final_segment = max(0.0, total_distance_miles - previous)
        if final_segment > 0 and checkpoints:
            final_checkpoint = checkpoints[-1]
            totals[final_checkpoint["risk"]] += final_segment
            if not final_checkpoint.get("forecast_available", True):
                unknown_miles += final_segment

        risk_miles = sum(totals.values())
        if risk_miles < total_distance_miles:
            totals["LOW"] += total_distance_miles - risk_miles
        elif risk_miles > total_distance_miles:
            scale = total_distance_miles / risk_miles
            for key in totals:
                totals[key] *= scale

        score = sum(
            miles * self.RISK_SCORE[risk]
            for risk, miles in ((key, totals[key]) for key in totals if key != "UNKNOWN")
        ) / total_distance_miles if total_distance_miles and not unknown_miles else None
        max_risk = "UNKNOWN" if unknown_miles > 0 else "LOW"
        for risk in ("MODERATE", "HIGH", "SEVERE", "NO_TRAVEL"):
            if totals[risk] > 0:
                max_risk = risk

        return {
            "low_miles": round(totals["LOW"], 2),
            "moderate_miles": round(totals["MODERATE"], 2),
            "high_miles": round(totals["HIGH"], 2),
            "severe_miles": round(totals["SEVERE"], 2),
            "no_travel_miles": round(totals["NO_TRAVEL"], 2),
            "unknown_miles": round(unknown_miles, 2),
            "average_risk_score": round(score, 2) if score is not None else None,
            "maximum_risk_category": max_risk,
        }
