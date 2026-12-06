export type RiskLevel = 'Low' | 'Moderate' | 'High' | 'Severe' | 'No Travel';

export interface Checkpoint {
  id: string;
  routeId: string;
  name: string;
  miles: number;
  coordinates: [number, number];
  windMph: number;
  rainInPerHour: number;
  snowInPerHour: number;
  risk: RiskLevel;
  summary: string;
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
  averageRisk: number;
  safetyStatus: RiskLevel;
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
