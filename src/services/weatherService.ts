import { mockWeatherSnapshots } from '@/data/mockData';
import type { WeatherSnapshot } from '@/types/weather';

export async function getWeatherForecast(): Promise<WeatherSnapshot[]> {
  return Promise.resolve(mockWeatherSnapshots);
}
