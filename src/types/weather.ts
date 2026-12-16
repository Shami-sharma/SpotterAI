import type { RiskLevel } from './route';

export type WeatherLayer = 'wind' | 'rain' | 'snow';

export interface WeatherSnapshot {
  hour: number;
  label: string;
  windMph: number | null;
  rainInPerHour: number | null;
  snowInPerHour: number | null;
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
