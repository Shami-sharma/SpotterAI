# Project memory

## Product intent & audience

- App: **Spotter AI** — a marine/fishing spotter dashboard (route planning + conditions).
- Core features: fixed sidebar navigation, independently scrolling dashboard content, interactive route map, weather overview, route comparison, forecast tools.
- Flow includes geocoding of location names into coordinates, route generation between locations, and per-route weather checkpoints.

## Brand personality & voice

- Data-driven, utilitarian tool aesthetic; name suggests AI-assisted spotting/insight.

## Visual design & UX direction

- Layout: fixed sidebar + main content area where the dashboard scrolls independently of the sidebar (classic app-shell pattern).
- Interactive map is a central component; companion panels for weather, comparison, and forecasts.

## Decisions, constraints & rationale

- Framework: Vite + React.
- Original local Django backend was replaced (folder kept untouched for local dev) after "Failed to fetch" errors; backend is now three Supabase edge functions — route planning, weather forecast, route ranking — with URLs built dynamically (a double-slash path bug was fixed).
- Supabase credentials: the app's `.env` was lost, causing "Backend is not configured" errors. Since these edge functions are public by design, the anon key requirement was **removed entirely** and the Supabase project URL is **embedded directly in the frontend source as a built-in default**. `VITE_SUPABASE_URL` can override it if the project changes. The app intentionally works with no `.env` file present.
- Geocoding uses **Open-Meteo's geocoding API**: Nominatim and Photon both reject/block cloud-server IPs, so public OSM-based geocoders are not viable server-side. Weather data via Open-Meteo works from functions.
- Error messages for provider failures include the provider host to ease debugging.
- Verified end to end: e.g. New York → Boston returns 2 routes with 9 weather checkpoints each; build passes with no browser errors; weather endpoint responds after the config fix.

## Open questions & assumptions

- Assumed "Spotter AI" targets anglers/boaters planning routes around weather; confirm audience and domain details.
- Map tile/data provider and styling direction not yet established; whether routes are user-created or AI-suggested is unclear (ranking function implies AI scoring).
- Whether the edge functions should eventually be secured (currently treated as fully public) — acceptable only as long as they carry no secrets.