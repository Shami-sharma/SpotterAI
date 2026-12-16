export type RiskLevel = 'Low' | 'Moderate' | 'High' | 'Severe' | 'No Travel' | 'Unknown';

export interface Checkpoint {
  id: string;
  routeId: string;
  name: string;
  miles: number;
  coordinates: [number, number];
  windMph: number | null;
  rainInPerHour: number | null;
  snowInPerHour: number | null;
  risk: RiskLevel;
  summary: string;
  latitude?: number;
  longitude?: number;
  estimatedArrivalTime?: string;
  forecastAvailable?: boolean;
  forecastTimestamp?: string | null;
  temperatureF?: number | null;
}

export interface Route {
  id: string;
  name: string;
  label: string;
  distanceMiles: number;
  travelMinutes: number;
  eta: string;
  severeMiles: number;
  highRiskMiles: number;
  averageRisk: number | null;
  safetyStatus: RiskLevel;
  forecastComplete: boolean;
  color: string;
  coordinates: [number, number][];
  summary: string;
  checkpoints: Checkpoint[];
}

export interface RouteSearchInput {
  origin: string;
  destination: string;
  departureDate: string;
  departureTime: string;
  loadWeight: number;
}
