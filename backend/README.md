# Spotter AI Backend

Standalone Django REST API for weather-aware truck route planning. The current
React frontend calls Supabase Edge Functions and does not send requests to this
Django API.

## Overview

The backend accepts origin and destination details, geocodes locations, requests up to three alternatives from OSRM, calculates checkpoints along real route geometry, retrieves hourly Open-Meteo forecasts, applies truck-specific weather risk rules, and ranks safe alternatives.

This backend does not synthesize route geometry. If routing or geocoding fails, the API returns a provider error.

## Stack

- Python 3.11+
- Django
- Django REST Framework
- django-cors-headers
- Requests
- python-dotenv
- SQLite locally; PostgreSQL compatible

## Project structure

```text
backend/
  config/
  routing/
  weather/
  recommendations/
  manage.py
  requirements.txt
  .env.example
  README.md
```

## Setup on Windows

```powershell
cd "C:\Users\Shammi Sharma\OneDrive\Desktop\Spotter AI\backend"
py -3.11 -m venv .venv
.venv\Scripts\activate
python -m pip install --upgrade pip
pip install -r requirements.txt
Copy-Item .env.example .env
python manage.py migrate
python manage.py runserver
```

The API is available at `http://127.0.0.1:8000/api/`.

## Environment variables

- `DJANGO_SECRET_KEY`: Django secret key.
- `DJANGO_DEBUG`: `true` or `false`.
- `DJANGO_ALLOWED_HOSTS`: comma-separated hosts.
- `CORS_ALLOWED_ORIGINS`: comma-separated frontend origins. Default: `http://localhost:5173`.
- `ROUTING_PROVIDER_URL`: OSRM-compatible routing base URL.
- `GEOCODER_PROVIDER_URL`: geocoder base URL. The bundled implementation uses Nominatim search parameters.
- `GEOCODER_USER_AGENT`: identifying user agent sent to the geocoder.
- `WEATHER_PROVIDER_URL`: Open-Meteo base URL.
- `EXTERNAL_API_TIMEOUT_SECONDS`: provider request timeout.
- `EXTERNAL_API_RETRY_ATTEMPTS`: retry count.
- `DB_ENGINE`, `DB_NAME`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`: database settings.

Open-Meteo and OSRM public endpoints do not require API credentials. Use a self-hosted or commercial provider when public rate limits are unsuitable.

## API endpoints

### Generate routes

`POST /api/routes/generate/`

```json
{
  "origin": "New York, NY",
  "destination": "Boston, MA",
  "departure_date": "2026-12-07",
  "departure_time": "08:30",
  "load_weight": 42000,
  "checkpoint_spacing_miles": 25
}
```

Returns provider route geometry, checkpoints, ETA, weather fields, risk statistics, and a recommendation.

### Saved routes

- `GET /api/routes/`
- `GET /api/routes/{id}/`

### Weather forecast

`POST /api/weather/forecast/`

```json
{
  "latitude": 40.7128,
  "longitude": -74.006,
  "timestamps": ["2026-12-07T12:00:00Z"],
  "forecast_hours": 12
}
```

Use either `timestamps` or `forecast_hours`. `forecast_hours` is limited to 0-48.

### Weather checkpoints

`GET /api/weather/checkpoints/`  
`GET /api/weather/checkpoints/?route_id=route_1`

### Rank routes

`POST /api/recommendations/rank/`

Send an object containing the route objects:

```json
{
  "routes": [
    {
      "id": "route_1",
      "duration_minutes": 240,
      "statistics": {
        "severe_miles": 0,
        "high_miles": 5,
        "average_risk_score": 1.2,
        "no_travel_miles": 0
      }
    }
  ]
}
```

### Health

`GET /api/health/`

## Risk conventions

Boundary values use the lower-inclusive category:

- Wind: 25 MODERATE, 35 HIGH, 45 SEVERE, 55 NO_TRAVEL.
- Rain: 0.10 MODERATE, 0.25 remains MODERATE, values above 0.25 reach HIGH, above 0.50 reach SEVERE, above 1.00 NO_TRAVEL.
- Snow: 0.5 MODERATE, 1.0 remains MODERATE, values above 1.0 reach HIGH, above 2.0 reach SEVERE, above 3.0 NO_TRAVEL.

Checkpoint risk is the highest of wind, rain, and snow. Load rules never reduce weather risk:

1. Wind 55 mph or greater: NO_TRAVEL for every load.
2. Wind 45 to below 55 mph and load above 30,000 lb: NO_TRAVEL.
3. Wind 35 to below 45 mph and load above 40,000 lb: at least SEVERE.

## Checkpoints and route mileage

Coordinates use haversine/geodesic interpolation along OSRM GeoJSON geometry. The service places checkpoints at 10, 25, or 50 miles and estimates checkpoint arrival by route distance progress.

For risk statistics, the segment from the previous checkpoint to each checkpoint receives that checkpoint's risk. The final route segment uses the final checkpoint's risk. The segment total is then scaled only if floating-point or provider geometry causes a sub-mile discrepancy. Segment totals are guaranteed not to exceed route mileage.

## Recommendation ranking

No-Travel routes are safety-critical and are excluded from recommendation when at least one safe route exists. If every route contains No-Travel mileage, the API returns an explicit warning and still provides deterministic comparison/ranking.

For otherwise eligible routes, ranking is:

1. Fewest Severe miles.
2. Fewest High-risk miles.
3. Lowest average risk score.
4. Shortest travel time.

## Testing

```powershell
python manage.py test
python manage.py check
python manage.py makemigrations --check
```

Tests mock external HTTP services and do not require live routing or weather providers.

## PostgreSQL

Set `DB_ENGINE=django.db.backends.postgresql` and supply the database variables. Install a PostgreSQL driver such as `psycopg[binary]` for deployments. Route geometry remains JSON-compatible and does not require PostGIS for this assessment implementation.

## Known limitations

- Public OSRM routing is for development and does not provide truck restrictions or commercial routing constraints.
- Public Nominatim usage must comply with its usage policy and requires a valid identifying user agent.
- Open-Meteo forecast reliability is limited to its 48-hour or provider-supported forecast horizon.
- Departures are interpreted in Django's configured UTC timezone in this initial implementation.
