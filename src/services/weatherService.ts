import type { WeatherSnapshot } from '@/types/weather';
import { getApi, postApi } from './api';

type BackendRisk = 'LOW' | 'MODERATE' | 'HIGH' | 'SEVERE' | 'NO_TRAVEL';

interface ForecastItem {
  forecast_available: boolean;
  timestamp: string | null;
  wind_speed_mph: number | null;
  rain_in_per_hour: number | null;
  snow_in_per_hour: number | null;
  temperature_f: number | null;
  risk: BackendRisk | null;
}

interface ForecastResponse {
  success: boolean;
  forecast: ForecastItem[];
}

function normalizeRisk(risk: BackendRisk | null): WeatherSnapshot['risk'] {
  const mapping: Record<BackendRisk, WeatherSnapshot['risk']> = {
    LOW: 'Low',
    MODERATE: 'Moderate',
    HIGH: 'High',
    SEVERE: 'Severe',
    NO_TRAVEL: 'No Travel',
  };
  if (!risk) return 'Low';
  return mapping[risk];
}

function formatForecastLabel(timestamp: string | null, hour: number): string {
  if (!timestamp) return `+${hour}h`;
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return `+${hour}h`;
  return date.toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' });
}

export async function getWeatherForecast(latitude: number, longitude: number): Promise<WeatherSnapshot[]> {
  const timestamps = Array.from({ length: 13 }, (_, index) => {
    const date = new Date(Date.now() + index * 4 * 60 * 60 * 1000);
    return date.toISOString();
  });
  const result = await postApi<ForecastResponse, { latitude: number; longitude: number; timestamps: string[] }>(
    '/weather/forecast/',
    { latitude, longitude, timestamps },
  );
  return result.forecast.map((item, index) => ({
    hour: index * 4,
    label: formatForecastLabel(item.timestamp, index * 4),
    windMph: item.wind_speed_mph ?? 0,
    rainInPerHour: item.rain_in_per_hour ?? 0,
    snowInPerHour: item.snow_in_per_hour ?? 0,
    risk: normalizeRisk(item.risk),
    timestamp: item.timestamp,
    forecastAvailable: item.forecast_available,
  }));
}

export async function getWeatherCheckpoints(routeId?: string): Promise<unknown> {
  const query = routeId ? `?route_id=${encodeURIComponent(routeId)}` : '';
  return getApi<unknown>(`/weather/checkpoints/${query}`);
}
