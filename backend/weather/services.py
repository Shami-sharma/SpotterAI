import logging
import os
from datetime import datetime, timedelta, timezone

import requests

logger = logging.getLogger(__name__)
RISK_RANK = {"LOW": 0, "MODERATE": 1, "HIGH": 2, "SEVERE": 3, "NO_TRAVEL": 4}


class WeatherServiceError(RuntimeError):
    pass


class WeatherService:
    def __init__(self):
        self.base_url = os.getenv("WEATHER_PROVIDER_URL", "https://api.open-meteo.com").rstrip("/")

    def _get(self, params):
        timeout = float(os.getenv("EXTERNAL_API_TIMEOUT_SECONDS", "12"))
        attempts = int(os.getenv("EXTERNAL_API_RETRY_ATTEMPTS", "2"))
        last_error = None
        for attempt in range(attempts):
            try:
                response = requests.get(
                    f"{self.base_url}/v1/forecast",
                    params=params,
                    timeout=timeout,
                )
                response.raise_for_status()
                return response.json()
            except requests.RequestException as exc:
                last_error = exc
                logger.warning("Weather API attempt %s failed: %s", attempt + 1, type(exc).__name__)
        raise WeatherServiceError(f"Weather provider is unavailable: {type(last_error).__name__}")

    def get_forecast(self, latitude, longitude, target_times=None):
        now = datetime.now(timezone.utc)
        target_times = target_times or [now]
        earliest = min(target_times)
        latest = max(target_times)
        horizon_hours = min(48, max(0, int((latest - now).total_seconds() / 3600) + 1))
        params = {
            "latitude": latitude,
            "longitude": longitude,
            "hourly": "temperature_2m,precipitation,snowfall,wind_speed_10m",
            "temperature_unit": "fahrenheit",
            "wind_speed_unit": "mph",
            "precipitation_unit": "inch",
            "forecast_days": "2",
            "timezone": "UTC",
        }
        data = self._get(params)
        if "hourly" not in data or "time" not in data["hourly"]:
            return {"forecast_available": False, "reason": "Provider returned no hourly forecast"}
        return self.parse_forecast(data, target_times)

    def parse_forecast(self, data, target_times):
        hourly = data.get("hourly", {})
        timestamps = hourly.get("time", [])
        parsed = []
        for timestamp in timestamps:
            try:
                dt = datetime.fromisoformat(timestamp.replace("Z", "+00:00"))
                if dt.tzinfo is None:
                    dt = dt.replace(tzinfo=timezone.utc)
                parsed.append(dt)
            except (TypeError, ValueError):
                parsed.append(None)

        def values_at(index):
            if index is None:
                return None
            snowfall_cm = hourly.get("snowfall", [None])[index] if index < len(hourly.get("snowfall", [])) else None
            return {
                "wind_speed_mph": hourly.get("wind_speed_10m", [None])[index] if index < len(hourly.get("wind_speed_10m", [])) else None,
                "rain_in_per_hour": hourly.get("precipitation", [None])[index] if index < len(hourly.get("precipitation", [])) else None,
                "snow_in_per_hour": round(float(snowfall_cm) / 2.54, 4) if snowfall_cm is not None else None,
                "temperature_f": hourly.get("temperature_2m", [None])[index] if index < len(hourly.get("temperature_2m", [])) else None,
            }

        results = []
        for target in target_times:
            if target.tzinfo is None:
                target = target.replace(tzinfo=timezone.utc)
            else:
                target = target.astimezone(timezone.utc)
            valid_indexes = [i for i, dt in enumerate(parsed) if dt is not None]
            if not valid_indexes:
                results.append({"forecast_available": False, "timestamp": None, **{k: None for k in (
                    "wind_speed_mph", "rain_in_per_hour", "snow_in_per_hour", "temperature_f")}})
                continue
            nearest = min(valid_indexes, key=lambda i: abs(parsed[i] - target))
            value = values_at(nearest)
            results.append({
                "forecast_available": all(
                    value[key] is not None
                    for key in ("wind_speed_mph", "rain_in_per_hour", "snow_in_per_hour")
                ),
                "timestamp": parsed[nearest].isoformat(),
                **value,
            })
        return results

    def get_forecast_for_coordinate(self, latitude, longitude, target_time):
        try:
            result = self.get_forecast(latitude, longitude, [target_time])
            if isinstance(result, list):
                return result[0]
            return result
        except WeatherServiceError as exc:
            logger.warning("Weather unavailable for checkpoint: %s", type(exc).__name__)
            return {
                "forecast_available": False,
                "timestamp": None,
                "wind_speed_mph": None,
                "rain_in_per_hour": None,
                "snow_in_per_hour": None,
                "temperature_f": None,
            }

    @staticmethod
    def classify_wind(wind_mph):
        if wind_mph is None:
            return "LOW"
        wind_mph = float(wind_mph)
        if wind_mph >= 55:
            return "NO_TRAVEL"
        if wind_mph >= 45:
            return "SEVERE"
        if wind_mph >= 35:
            return "HIGH"
        if wind_mph >= 25:
            return "MODERATE"
        return "LOW"

    @staticmethod
    def classify_rain(rain):
        if rain is None:
            return "LOW"
        rain = float(rain)
        if rain > 1.0:
            return "NO_TRAVEL"
        if rain > 0.50:
            return "SEVERE"
        if rain > 0.25:
            return "HIGH"
        if rain >= 0.10:
            return "MODERATE"
        return "LOW"

    @staticmethod
    def classify_snow(snow):
        if snow is None:
            return "LOW"
        snow = float(snow)
        if snow > 3.0:
            return "NO_TRAVEL"
        if snow > 2.0:
            return "SEVERE"
        if snow > 1.0:
            return "HIGH"
        if snow >= 0.5:
            return "MODERATE"
        return "LOW"

    @staticmethod
    def combined_risk(*risks):
        risks = [risk for risk in risks if risk in RISK_RANK]
        return max(risks, key=lambda risk: RISK_RANK[risk]) if risks else "LOW"

    @staticmethod
    def apply_load_rule(risk, wind_mph, load_lbs):
        if wind_mph is None:
            return risk
        wind_mph = float(wind_mph)
        load_lbs = float(load_lbs)
        required = risk
        if wind_mph >= 55:
            required = "NO_TRAVEL"
        elif 45 <= wind_mph < 55 and load_lbs > 30000:
            required = "NO_TRAVEL"
        elif 35 <= wind_mph < 45 and load_lbs > 40000:
            if RISK_RANK.get(risk, -1) < RISK_RANK["SEVERE"]:
                required = "SEVERE"
        return max((required, risk), key=lambda value: RISK_RANK.get(value, -1))
