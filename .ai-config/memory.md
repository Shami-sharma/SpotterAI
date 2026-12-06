# Project memory

## Product intent & audience

- Spotter AI: web dashboard helping truck drivers pick the safest route based on weather (wind, rain, snow), load weight, travel time, and ETA.
- Generates 3 route alternatives and recommends the safest one using a priority order: fewest severe miles → fewest high-risk miles → lowest average risk → shortest travel time.
- Audience: truck drivers / logistics operators; professional logistics-tech SaaS positioning.
- Frontend-only for now; a Django REST backend will be developed separately, so all API calls must stay behind a modular service layer (`services/api.ts`, `routeService.ts`, `weatherService.ts`).

## Brand personality & voice

- Premium, trustworthy, safety-first logistics product; professional and data-driven rather than playful.
- Voice should convey safety urgency clearly (e.g., "No Travel" states) while staying calm and informative.

## Visual design & UX direction

- Modern dark navy + white theme; premium SaaS dashboard aesthetic, clean cards, professional typography, smooth but purposeful animations.
- Desktop-first layout, mobile-friendly responsive behavior.
- Layout: sidebar nav (Dashboard, Plan a Route, Route Comparison, Weather Forecast, Settings) + top navbar (logo, current weather summary, notifications, profile).
- Risk color system (shared across UI, map, heatmap): Low=green, Moderate=yellow, High=orange, Severe=red, No Travel=dark red; `RiskBadge` component standardizes this.
- Interactive map (React Leaflet): three color-differentiated routes, checkpoint markers every 10/25/50 mi with clickable weather details, route summary on selection.
- Weather heatmap with wind/rain/snow layers and 0–48h forecast time slider.
- Form validation is functional and required fields enforced; no non-functional buttons.
- Stack choices: React + Vite + TS, Tailwind, shadcn/ui, Lucide icons, React Leaflet (pinned to a React 18-compatible version), Recharts. Prefer lucide-react over extra icon/UI packages per `.bolt/prompt`.

## Decisions, constraints & rationale

- Domain rules encoded in `utils/risk.ts` (wind/rain/snow thresholds → 5 risk levels) plus load rules: wind ≥55 mph → No Travel any load; 45–54 mph + load >30,000 lbs → No Travel; 35–44 mph + load >40,000 lbs → Severe.
- TypeScript interfaces for `Route`, `Weather` (WeatherSnapshot), and `Checkpoint` live in `src/types/`; mock data isolated in `src/data/mockData.ts`, never in UI components.
- Component structure: `components/layout` (Sidebar, Navbar, DashboardLayout), `components/routes` (RouteForm, RouteCard, RouteComparison, RouteRecommendation), `components/map` (RouteMap, CheckpointMarker), `components/weather` (WeatherHeatmap, WeatherSlider, RiskBadge, CheckpointDetails).
- Starter was near-empty; built fresh rather than refactored. Lint, typecheck, and production build pass; only a non-blocking bundle-size warning from map/chart libs.
- Backend API shape intentionally unspecified — service layer is a swappable adapter for future Django endpoints.

## Open questions & assumptions

- Real weather/routing data sources and Django endpoint contracts are undecided; mock data is realistic but placeholder.
- Checkpoint spacing logic (10 vs 25 vs 50 miles) may need a concrete rule when real routes arrive.
- Auth/user profile behavior and notifications content are currently UI-only.
- Settings page scope (units, alert preferences, etc.) not yet defined.
- `logo.svg` in `public/` exists per the planned structure but branding assets have not been finalized.