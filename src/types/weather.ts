import type { RiskLevel } from './route';

export type WeatherLayer = 'wind' | 'rain' | 'snow';

export interface WeatherSnapshot {
  hour: number;
  label: string;
  windMph: number;
  rainInPerHour: number;
  snowInPerHour: number;
  risk: RiskLevel;
  timestamp?: string | null;
  forecastAvailable?: boolean;
}

export interface WeatherMetric {
  label: string;
  value: string;
  unit: string;
  status: RiskLevel;
  detail: string;
}
