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
- Backend history: local Django backend caused "Failed to fetch" errors and was replaced by three Supabase edge functions (route planning, weather forecast, route ranking), with URLs built dynamically (double-slash bug fixed). Original Django folder kept untouched locally.
- The Django backend was subsequently deployed to **Vercel**; initial deployment failed requests because it only trusted `localhost`. Fixed via `ALLOWED_HOSTS = ["*"]` and open CORS (acceptable for dev/demo; should be pinned to the real domain before production). Requires a Vercel redeploy for settings to take effect.
- Frontend is now backend-flexible: `VITE_DJANGO_API_URL` (Vercel Django `/api`) if set, otherwise the working Supabase edge functions (current default).
- Supabase: `.env` was lost; anon key requirement removed entirely and Supabase project URL embedded as built-in default (overridable via `VITE_SUPABASE_URL`). App intentionally runs with no `.env`.
- Geocoding uses **Open-Meteo's geocoding API**; Nominatim/Photon block cloud-server IPs, so public OSM geocoders aren't viable server-side. Open-Meteo weather works from functions. Provider-failure error messages include the provider host for debugging.
- Django deployment details: `DEBUG=True`, WhiteNoise for static, DRF with `AllowAny` permissions, apps `routing`/`weather`/`recommendations`, CORS via corsheaders. The settings dump surfaced a DEBUG error page — standard noise, no new project constraints beyond the Vercel hosting above.
- Verified end to end: New York → Boston returns 2 routes with 9 weather checkpoints each; build passes with no browser errors.

## Open questions & assumptions

- Assumed "Spotter AI" targets anglers/boaters planning routes around weather; confirm audience and domain details.
- Map tile/data provider and styling direction not yet established; whether routes are user-created or AI-suggested is unclear (ranking function implies AI scoring).
- Security posture of backends: Supabase edge functions treated as fully public (fine while carrying no secrets); Django on Vercel uses `ALLOWED_HOSTS = ["*"]`, open CORS, `DEBUG=True`, and DRF `AllowAny` — all need tightening before production.
- Which backend becomes the long-term primary (Django on Vercel vs Supabase functions) is unresolved; frontend currently defaults to Supabase.