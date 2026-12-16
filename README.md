# Spotter AI

Spotter AI is a weather-aware truck route-planning prototype. It accepts a
trip's origin, destination, departure time, and truck load, then presents
available route alternatives with weather checkpoints, risk indicators, a map,
and a recommendation.

This is a decision-support demo, not a truck navigation or safety system. The
public routing provider does not account for truck restrictions, and weather
coverage and forecast availability can vary.

## What is implemented

- React/TypeScript dashboard and route-planning form.
- Up to three alternative routes from the public OSRM routing service, when
  alternatives are available.
- Geocoding with Nominatim and hourly forecasts from Open-Meteo.
- Wind, rain, and snowfall categories; load-sensitive wind rules; risk-mile
  summaries; deterministic route ranking.
- Leaflet route visualization with selectable routes and checkpoint markers.
- A forecast chart and slider, comparing time samples at one coordinate.
- Supabase Edge Functions used by the deployed frontend.
- A separate Django REST API implementation with saved route calculations.

The deployed frontend calls Supabase Edge Functions. It does **not** call the
Django API, and it does not currently persist data to Supabase PostgreSQL.
Details and limits are in [PROJECT_EXPLANATION.md](./PROJECT_EXPLANATION.md).

## Architecture

```text
Browser (React/Vite)
  └── fetch → Supabase Edge Functions
        ├── routes-generate → Nominatim, OSRM, Open-Meteo
        ├── weather-forecast → Open-Meteo
        └── recommendations-rank → route ranking

Separate implementation (not called by the current frontend):
React/Vite ──X── Django REST API
                    ├── Nominatim, OSRM, Open-Meteo
                    └── Django ORM → SQLite by default
```

Supabase is currently an Edge Functions host, not the application's database.
The Django API can be configured for PostgreSQL, but that is independent of
the current frontend deployment.

## Technology

| Area | Technology |
|---|---|
| Frontend | React 18, TypeScript, Vite |
| UI and charts | Tailwind CSS, Lucide, Recharts |
| Map | Leaflet and React Leaflet; OpenStreetMap tiles |
| Deployed API | Supabase Edge Functions (Deno/TypeScript) |
| Providers | Nominatim, OSRM, Open-Meteo |
| Separate API | Python, Django, Django REST Framework, Requests |
| Separate API database | SQLite by default; PostgreSQL settings supported |

## Repository layout

```text
.
├── src/
│   ├── components/       # Layout, route, map, and weather UI
│   ├── pages/            # Dashboard, planner, forecast, settings
│   ├── services/         # Supabase function HTTP calls and response mapping
│   ├── types/            # Frontend route and weather contracts
│   └── utils/            # Risk display helpers
├── supabase/
│   ├── config.toml
│   └── functions/        # routes-generate, weather-forecast, recommendations-rank
├── backend/              # Separate Django API
├── .env.example
├── package.json
└── README.md
```

## Requirements

- Node.js compatible with Vite 7 (Node 20.19+ or 22.12+).
- npm.
- Python 3.11+ for the Django API.
- A Supabase project and Supabase CLI to deploy the Edge Functions.

## Frontend setup

From this directory (the frontend project root):

```powershell
npm ci
Copy-Item .env.example .env.local
```

Set the following values in `.env.local`:

```dotenv
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

The anon/publishable key is intended for browser use and is not a service-role
secret. Never put a Supabase service-role key or database password in a
`VITE_*` variable. Restart Vite after changing environment variables.

Start the frontend:

```powershell
npm run dev
```

The Vite development server proxies `/api` to `http://127.0.0.1:8000`, but the
current frontend API service uses Supabase function URLs rather than that
proxy.

## Django API setup

The Django project is in `backend/`. It is a standalone implementation; the
current React application does not send its requests to this API.

```powershell
Set-Location backend
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
python manage.py migrate
python manage.py check
python manage.py runserver
```

The API listens at `http://127.0.0.1:8000/`. The default database is SQLite.
`DB_ENGINE`, `DB_NAME`, `DB_HOST`, `DB_PORT`, `DB_USER`, and `DB_PASSWORD` can
be set for PostgreSQL. No Supabase connection is configured by default.

### Django environment variables

`backend/.env.example` documents:

- `DJANGO_SECRET_KEY`, `DJANGO_DEBUG`, `DJANGO_ALLOWED_HOSTS`
- `CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS`
- `ROUTING_PROVIDER_URL`, `GEOCODER_PROVIDER_URL`, `GEOCODER_USER_AGENT`,
  `WEATHER_PROVIDER_URL`
- `EXTERNAL_API_TIMEOUT_SECONDS`, `EXTERNAL_API_RETRY_ATTEMPTS`
- `DB_ENGINE`, `DB_NAME`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`

Use a unique secret key and production-specific host/origin settings when
deploying Django. Do not commit `.env` files.

## API reference

### Supabase Edge Functions (used by the frontend)

Base URL: `${VITE_SUPABASE_URL}/functions/v1`

#### Generate route options

`POST /routes-generate`

```json
{
  "origin": "New York, NY",
  "destination": "Boston, MA",
  "departure_date": "2026-12-17",
  "departure_time": "13:30",
  "load_weight": 42000,
  "checkpoint_spacing_miles": 25
}
```

The response contains `routes` with geometry, checkpoints, forecast fields, and
risk statistics. OSRM may return fewer than three alternatives.

#### Get a point forecast

`POST /weather-forecast`

```json
{
  "latitude": 40.7128,
  "longitude": -74.006,
  "timestamps": ["2026-12-17T13:30:00Z"]
}
```

Alternatively, send `forecast_hours` (0–48). The response contains forecast
values and a risk category for each requested timestamp.

#### Rank route options

`POST /recommendations-rank`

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

The response includes the recommended route ID, ranking details, and safety
warnings.

### Django REST API (separate implementation)

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health/` | Health response |
| POST | `/api/routes/generate/` | Generate and save route calculations |
| GET | `/api/routes/` | List recent saved calculations |
| GET | `/api/routes/{id}/` | Read a saved calculation |
| POST | `/api/weather/forecast/` | Forecast for coordinates and timestamps |
| GET | `/api/weather/checkpoints/` | Checkpoints from the latest saved calculation |
| POST | `/api/recommendations/rank/` | Rank supplied routes |

See `backend/README.md` and the Django serializers for request validation and
response details.

## Risk and recommendation rules

The current backend and Edge Function implementations use these thresholds:

| Measure | Moderate | High | Severe | No travel |
|---|---:|---:|---:|---:|
| Wind (mph) | ≥25 | ≥35 | ≥45 | ≥55 |
| Rain (in/hr) | ≥0.10 | >0.25 | >0.50 | >1.00 |
| Snow (in/hr) | ≥0.5 | >1.0 | >2.0 | >3.0 |

The checkpoint risk is the highest category across wind, rain, and snow.
Additional wind rules raise risk for heavy loads: wind ≥45 mph with a load
above 30,000 lb is No Travel; wind ≥35 and <45 mph with a load above 40,000 lb
is at least Severe.

Ranking prefers routes without No Travel segments, then compares severe miles,
high-risk miles, average risk score, and travel time. If all options contain No
Travel segments, the service returns a warning and still ranks them for
comparison.

## Supabase configuration and deployment

The Edge Function configuration is in `supabase/config.toml`. Link this project
to your own Supabase project, then deploy the functions from this directory:

```powershell
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase functions deploy routes-generate
supabase functions deploy weather-forecast
supabase functions deploy recommendations-rank
```

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as Vercel environment
variables and redeploy the frontend. The frontend is a static Vite build
(`npm run build`, output in `dist/`).

The current Supabase function configuration disables JWT verification. Treat
these endpoints as public demo endpoints; add authentication, authorization,
rate limits, and appropriate CORS restrictions before using them with
operational or private data. No Supabase SQL schema, table migration, or
database client is present in this project.

## Tests and checks

Frontend, from this directory:

```powershell
npm run lint
npm run typecheck
npm run build
```

Django, from `backend/`:

```powershell
python manage.py check
python manage.py test
python manage.py makemigrations --check
```

The Django tests mock provider HTTP calls. They do not prove live provider
availability or Supabase database connectivity.

## Known limitations

- The deployed frontend and Django API are separate implementations; frontend
  route calls go to Supabase Functions, not Django.
- Supabase PostgreSQL persistence is not implemented. Django saves calculations
  using its configured database when the Django API is called.
- Edge Function route generation obtains an hourly forecast at the origin and
  uses that series for checkpoint arrival times; it does not fetch a separate
  weather grid along the full corridor.
- The weather chart is a time series for one coordinate, not a spatial weather
  heatmap. The map uses OpenStreetMap tiles and risk-colored checkpoints; its
  Weather/Roads control does not load a separate weather tile layer.
- Missing checkpoint forecasts are displayed as Unknown. Routes with incomplete
  forecast coverage are excluded from recommendation; when every route is
  incomplete, the API withholds its recommendation.
- Requested forecast times can extend beyond provider availability; nearest
  available hours may be repeated at the end of the displayed window.
- Departure inputs are parsed as UTC by the Edge Function; local timezone
  interpretation is not implemented.
- OSRM's public driving profile is not truck-specific and does not guarantee
  truck-compliant routes. Nominatim, OSRM, Open-Meteo, and OpenStreetMap have
  external availability, policy, and usage limits.
- Dashboard identity, workspace, some summary labels, and “updated” timestamps
  are demo content rather than account-backed data.

