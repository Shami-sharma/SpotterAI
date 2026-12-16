import type { Route, RouteSearchInput } from '@/types/route';
import { postApi } from './api';

type BackendRisk = 'LOW' | 'MODERATE' | 'HIGH' | 'SEVERE' | 'NO_TRAVEL' | 'UNKNOWN';

interface BackendCheckpoint {
  id: string;
  route_id: string;
  name: string;
  miles: number;
  coordinates: [number, number];
  wind_mph: number | null;
  rain_in_per_hour: number | null;
  snow_in_per_hour: number | null;
  temperature_f: number | null;
  estimated_arrival_time: string;
  forecast_available: boolean;
  forecast_timestamp: string | null;
  risk: BackendRisk;
  summary: string;
}

interface BackendRoute {
  id: string;
  name: string;
  distance_miles: number;
  duration_minutes: number;
  eta: string;
  geometry: [number, number][];
  checkpoints: BackendCheckpoint[];
  statistics: {
    severe_miles: number;
    high_miles: number;
    average_risk_score: number | null;
    unknown_miles: number;
    maximum_risk_category: BackendRisk;
  };
  safety_status: BackendRisk;
}

interface RouteGenerateResponse {
  success: boolean;
  routes: BackendRoute[];
  recommendation: {
    route_id: string;
    reason: string;
  };
}

export interface RouteRecommendation {
  route_id: string | null;
  reason: string;
  rankings: Array<{ rank: number; route_id: string; forecast_complete: boolean; contains_no_travel: boolean }>;
  safety_warnings: string[];
  all_routes_have_no_travel: boolean;
}

function normalizeRisk(risk: BackendRisk): Route['safetyStatus'] {
  const labels = {
    LOW: 'Low',
    MODERATE: 'Moderate',
    HIGH: 'High',
    SEVERE: 'Severe',
    NO_TRAVEL: 'No Travel',
    UNKNOWN: 'Unknown',
  } satisfies Record<BackendRisk, Route['safetyStatus']>;
  return labels[risk];
}

function formatEta(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

function normalizeRoute(route: BackendRoute, index: number): Route {
  const color = ['#23c483', '#f4b740', '#5f8df7'][index] || '#5f8df7';
  const forecastComplete = route.statistics.unknown_miles === 0
    && route.checkpoints.length > 0
    && route.checkpoints.every((checkpoint) => checkpoint.forecast_available && checkpoint.risk !== 'UNKNOWN');
  const safetyStatus = !forecastComplete && route.safety_status !== 'NO_TRAVEL'
    ? 'Unknown'
    : normalizeRisk(route.safety_status);
  return {
    id: route.id,
    name: route.name,
    label: route.id,
    distanceMiles: route.distance_miles,
    travelMinutes: Math.round(route.duration_minutes),
    eta: formatEta(route.eta),
    severeMiles: route.statistics.severe_miles,
    highRiskMiles: route.statistics.high_miles,
    averageRisk: route.statistics.average_risk_score,
    safetyStatus,
    forecastComplete,
    color,
    coordinates: route.geometry.map(([longitude, latitude]) => [latitude, longitude]),
    summary: !forecastComplete
      ? 'Weather forecast unavailable at one or more checkpoints.'
      : safetyStatus === 'No Travel'
        ? 'No-travel conditions detected along this route.'
        : `${safetyStatus} overall weather risk.`,
    checkpoints: route.checkpoints.map((checkpoint) => ({
      id: checkpoint.id,
      routeId: checkpoint.route_id,
      name: checkpoint.name,
      miles: checkpoint.miles,
      coordinates: [checkpoint.coordinates[0], checkpoint.coordinates[1]],
      windMph: checkpoint.wind_mph,
      rainInPerHour: checkpoint.rain_in_per_hour,
      snowInPerHour: checkpoint.snow_in_per_hour,
      risk: checkpoint.forecast_available ? normalizeRisk(checkpoint.risk) : 'Unknown',
      summary: checkpoint.forecast_available
        ? checkpoint.summary
        : 'Forecast unavailable for this checkpoint.',
      latitude: checkpoint.coordinates[0],
      longitude: checkpoint.coordinates[1],
      estimatedArrivalTime: checkpoint.estimated_arrival_time,
      forecastAvailable: checkpoint.forecast_available,
      forecastTimestamp: checkpoint.forecast_timestamp,
      temperatureF: checkpoint.temperature_f,
    })),
  };
}

export async function findSafeRoutes(input: RouteSearchInput): Promise<Route[]> {
  const result = await postApi<RouteGenerateResponse, Record<string, unknown>>('routes-generate', {
    origin: input.origin,
    destination: input.destination,
    departure_date: input.departureDate,
    departure_time: input.departureTime,
    load_weight: input.loadWeight,
    checkpoint_spacing_miles: 25,
  });
  if (!result.success) throw new Error('The route provider did not return route results.');
  const routes = result.routes.map(normalizeRoute);
  if (!routes.length) throw new Error('No routes with usable geometry were returned.');

  const rankResult = await postApi<{ success: boolean; recommendation: RouteRecommendation }, { routes: BackendRoute[] }>(
    'recommendations-rank',
    { routes: result.routes },
  );
  const recommendedId = rankResult.recommendation.route_id;
  return recommendedId
    ? [
      ...routes.filter((route) => route.id === recommendedId),
      ...routes.filter((route) => route.id !== recommendedId),
    ]
    : routes;
}

export function getRecommendedRoute(routes: Route[]): Route | undefined {
  return routes.find((route) => route.forecastComplete);
}
