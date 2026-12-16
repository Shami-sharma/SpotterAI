# Spotter AI: Project Explanation

This guide describes the code currently in the repository. It distinguishes the
deployed frontend path from the standalone Django API so the two are not
mistaken for one integrated request flow.

## 1. Application at a glance

The application has three main parts:

1. A React/TypeScript single-page dashboard in `src/`.
2. Three Supabase Edge Functions in `supabase/functions/`. These are the API
   currently called by the frontend.
3. A separate Django REST API in `backend/`. It implements similar route,
   weather, and recommendation operations, but the React services do not call
   it.

The current frontend/API request path is:

```text
src/App.tsx
  → src/services/routeService.ts or weatherService.ts
  → src/services/api.ts
  → ${VITE_SUPABASE_URL}/functions/v1/<function>
  → Edge Function
  → Nominatim / OSRM / Open-Meteo (as needed)
```

The `vite.config.ts` `/api` proxy points at local Django, but the frontend
services build Supabase function URLs instead. The proxy does not connect the
current UI to Django.

## 2. How the frontend works

### Entry point and state

- `src/main.tsx` mounts `App` inside React `StrictMode` and imports the global
  stylesheet.
- `src/App.tsx` owns the current page, route form, returned route list,
  selected route, weather snapshots, loading state, and API error.
- On initial render, `App` requests a forecast for fixed New York coordinates.
  After route planning, it requests another forecast using the first
  checkpoint of the first returned route.
- The app passes shared state and callbacks to the page components. Navigation
  is local component state rather than a URL router.

### Route planning and response mapping

- `src/components/routes/RouteForm.tsx` captures origin, destination, date,
  time, and load weight. HTML `required`/`min` attributes provide basic client
  checks; the API performs additional validation.
- `src/services/routeService.ts` submits a route request, converts backend
  snake_case fields to frontend types, converts `[longitude, latitude]` route
  geometry to Leaflet's `[latitude, longitude]` order, and requests a separate
  recommendation ranking.
- `src/types/route.ts` defines route, checkpoint, and risk types.
- `src/pages/PlanRoute.tsx` and `src/pages/Dashboard.tsx` render route cards,
  recommendation details, map, and comparison table.

The frontend currently marks the first item in the ranked route list as the
recommendation. The recommendation API response is used to order the list.

### Map and weather UI

- `src/components/map/RouteMap.tsx` draws route geometries using
  `react-leaflet`, provides route selection and map expansion, and renders
  checkpoint markers.
- `src/components/map/CheckpointMarker.tsx` assigns marker colors by risk and
  opens a checkpoint popup.
- `src/components/weather/WeatherHeatmap.tsx` renders a Recharts time series
  for wind, rain, or snow.
- `src/components/weather/WeatherSlider.tsx` selects one of the returned time
  samples.
- `src/services/weatherService.ts` requests 13 timestamps separated by four
  hours. The chart is a time series for a single coordinate; it is not a
  geospatial heatmap over a route.

The map uses OpenStreetMap tiles. Its Weather/Roads buttons do not switch
between separate weather and road tile providers; route geometry and
risk-colored checkpoints are the visible overlays.

## 3. How the frontend calls Supabase

`src/services/api.ts` reads `VITE_SUPABASE_URL` and
`VITE_SUPABASE_ANON_KEY` from Vite's environment and makes `fetch` calls to
`/functions/v1/`. It does not import the Supabase JavaScript client. The
browser-side anon key is public by design; a service-role key must never be
placed in a `VITE_*` variable.

The API adapters are:

- `src/services/routeService.ts`
  - `findSafeRoutes` calls `routes-generate`, normalizes each route, then calls
    `recommendations-rank`.
  - `getRecommendedRoute` returns the first route after ordering.
- `src/services/weatherService.ts`
  - `getWeatherForecast` calls `weather-forecast` and converts the response to
    display snapshots.
  - `getWeatherCheckpoints` is an adapter for the Django-style endpoint; it is
    not used by the current page flow.

No Supabase SQL schema, table access, or database persistence layer is present.
The Edge Functions calculate and return results but do not save route
calculations to Supabase PostgreSQL.

## 4. How route generation works

The deployed path is `supabase/functions/routes-generate/index.ts`:

1. It checks request method and validates required route text, load weight,
   checkpoint spacing, and departure date/time. Departure values are parsed
   with a `Z` suffix, so they are treated as UTC.
2. It geocodes origin and destination with Nominatim.
3. It requests driving alternatives from OSRM and keeps up to three returned
   route geometries.
4. It derives checkpoint locations by traversing the route coordinates using
   haversine distance and linear interpolation between adjacent coordinates.
5. It estimates arrival time at each checkpoint from route progress and total
   OSRM duration.
6. It requests hourly Open-Meteo weather at the origin and uses that hourly
   series to select values for checkpoint arrival times. It does not request
   distinct weather data for each checkpoint coordinate.
7. It applies the risk rules and returns route geometry, checkpoints,
   statistics, and a provisional recommendation.

The Edge Function's provisional recommendation is the first route. The
frontend then calls `recommendations-rank` to calculate its displayed ordering.

The Django implementation uses
`backend/routing/services.py::RouteGenerationService.generate` and
`_build_checkpoints`. It makes weather requests through
`backend/weather/services.py::WeatherService`; it is a separate implementation
with different provider-call behavior from the deployed Edge Function.

## 5. How weather and risk work

Open-Meteo supplies hourly temperature, precipitation, snowfall, and wind.
Snowfall is converted from centimeters to inches. The route generator chooses
the nearest available hourly timestamp for each requested arrival.

Wind, rain, and snow are classified separately; the checkpoint's category is
the highest of the three. The weight rules can only increase the category:

- Wind at least 55 mph: No Travel for any load.
- Wind from 45 to below 55 mph with a load above 30,000 lb: No Travel.
- Wind from 35 to below 45 mph with a load above 40,000 lb: at least Severe.

Risk-mile totals apply each checkpoint's category to the segment ending at
that checkpoint. The final segment uses the final checkpoint category. The
average score is a distance-weighted average of category values `LOW=0`,
`MODERATE=1`, `HIGH=2`, `SEVERE=3`, and `NO_TRAVEL=4`.

When any required wind, rain, or snowfall value is missing, checkpoint forecast
availability is false and the checkpoint risk is Unknown. Route statistics
report unavailable forecast miles and omit an average risk score when coverage
is incomplete. The recommendation service excludes incomplete routes whenever
fully forecasted routes exist; if all routes are incomplete, it returns no
recommendation and a warning.

## 6. How recommendations are ranked

`supabase/functions/recommendations-rank/index.ts` and
`backend/recommendations/services.py::RecommendationService.rank` implement the
same broad ordering:

1. Routes containing No Travel mileage are placed after routes without it.
2. Lowest severe miles.
3. Lowest high-risk miles.
4. Lowest average risk score.
5. Shortest duration.

If every route has No Travel mileage, the service returns a warning and still
provides a deterministic ranking for comparison. The recommendation is not a
guarantee that a route is safe or truck-compliant.

## 7. Django API and database

The Django project in `backend/` is a standalone API:

- `backend/config/settings.py` loads `backend/.env`, configures Django REST
  Framework, CORS, provider settings, and database connection settings.
- `backend/config/urls.py` exposes health, routing, weather, and
  recommendation URLs.
- `backend/routing/views.py` validates route requests, calls route generation,
  ranks results, and stores each response in `RouteCalculation`.
- `backend/routing/models.py` defines `RouteCalculation`, including JSON route
  response data.
- `backend/weather/views.py` exposes point forecasts and checkpoints from the
  latest saved calculation.
- `backend/recommendations/views.py` exposes the ranking endpoint.

The default database is SQLite at `backend/db.sqlite3`. PostgreSQL can be
selected with the `DB_*` environment variables and the installed psycopg
driver. This setting does not configure Supabase automatically. In particular,
the React frontend's Edge Function path does not use this Django database.

## 8. Tests

The Django test modules cover health and input validation, geospatial
interpolation, risk threshold boundaries, load rules, route statistics,
recommendation ordering, and mocked weather-provider behavior.

Run them from `backend/`:

```powershell
python manage.py check
python manage.py test
python manage.py makemigrations --check
```

Frontend checks are defined in `package.json`:

```powershell
npm run lint
npm run typecheck
npm run build
```

Automated Django tests mock external HTTP calls. They do not prove that the
deployed Supabase project, live providers, or a production database are
available.

## 9. Important operational boundaries

- OSRM's public driving profile is not a commercial truck-routing profile.
- Nominatim, OSRM, Open-Meteo, and OpenStreetMap have availability and usage
  policies outside this application's control.
- The configured Edge Functions currently do not persist data to Supabase.
- Forecast queries beyond the provider's available hours can resolve to the
  nearest available sample, including repeated end-of-range values.
- Profile names, workspace names, weather refresh labels, and some dashboard
  metrics are demo UI content rather than account-backed records.
- The current Edge Function configuration has JWT verification disabled.
  Before real operational use, add authentication and authorization, rate
  limits, and production-appropriate CORS restrictions.

