const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

const RISK_RANK: Record<string, number> = { LOW: 0, MODERATE: 1, HIGH: 2, SEVERE: 3, NO_TRAVEL: 4 };

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
}

function classifyWind(windMph: number | null): string {
  if (windMph === null) return 'LOW';
  if (windMph >= 55) return 'NO_TRAVEL';
  if (windMph >= 45) return 'SEVERE';
  if (windMph >= 35) return 'HIGH';
  if (windMph >= 25) return 'MODERATE';
  return 'LOW';
}

function classifyRain(rain: number | null): string {
  if (rain === null) return 'LOW';
  if (rain > 1.0) return 'NO_TRAVEL';
  if (rain > 0.5) return 'SEVERE';
  if (rain > 0.25) return 'HIGH';
  if (rain >= 0.1) return 'MODERATE';
  return 'LOW';
}

function classifySnow(snow: number | null): string {
  if (snow === null) return 'LOW';
  if (snow > 3.0) return 'NO_TRAVEL';
  if (snow > 2.0) return 'SEVERE';
  if (snow > 1.0) return 'HIGH';
  if (snow >= 0.5) return 'MODERATE';
  return 'LOW';
}

function combinedRisk(...risks: string[]): string {
  const valid = risks.filter((risk) => risk in RISK_RANK);
  return valid.length ? valid.reduce((a, b) => (RISK_RANK[b] > RISK_RANK[a] ? b : a)) : 'LOW';
}

interface HourlyData {
  time?: string[];
  temperature_2m?: (number | null)[];
  precipitation?: (number | null)[];
  snowfall?: (number | null)[];
  wind_speed_10m?: (number | null)[];
}

function parseHourlyTimestamp(value: string): number | null {
  const normalized = value.length === 16 ? `${value}:00Z` : value;
  const time = Date.parse(normalized);
  return Number.isNaN(time) ? null : time;
}

function valueAt(values: (number | null)[] | undefined, index: number): number | null {
  if (!values || index >= values.length) return null;
  const value = values[index];
  return value === null || value === undefined ? null : value;
}

function snapshotAt(hourly: HourlyData, targetMs: number) {
  const times = (hourly.time ?? []).map(parseHourlyTimestamp);
  const validIndexes = times.map((t, i) => (t === null ? null : i)).filter((i): i is number => i !== null);
  if (!validIndexes.length) {
    return { forecast_available: false, timestamp: null, wind_speed_mph: null, rain_in_per_hour: null, snow_in_per_hour: null, temperature_f: null };
  }
  const nearest = validIndexes.reduce((best, i) => (Math.abs((times[i] as number) - targetMs) < Math.abs((times[best] as number) - targetMs) ? i : best));
  const snowfallCm = valueAt(hourly.snowfall, nearest);
  const wind = valueAt(hourly.wind_speed_10m, nearest);
  const rain = valueAt(hourly.precipitation, nearest);
  const snow = snowfallCm === null ? null : Math.round((snowfallCm / 2.54) * 10000) / 10000;
  return {
    forecast_available: wind !== null && rain !== null && snow !== null,
    timestamp: new Date(times[nearest] as number).toISOString(),
    wind_speed_mph: wind,
    rain_in_per_hour: rain,
    snow_in_per_hour: snow,
    temperature_f: valueAt(hourly.temperature_2m, nearest),
  };
}

async function fetchHourly(latitude: number, longitude: number): Promise<HourlyData> {
  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.searchParams.set('latitude', String(latitude));
  url.searchParams.set('longitude', String(longitude));
  url.searchParams.set('hourly', 'temperature_2m,precipitation,snowfall,wind_speed_10m');
  url.searchParams.set('temperature_unit', 'fahrenheit');
  url.searchParams.set('wind_speed_unit', 'mph');
  url.searchParams.set('precipitation_unit', 'inch');
  url.searchParams.set('forecast_days', '2');
  url.searchParams.set('timezone', 'UTC');
  const response = await fetch(url.toString());
  if (!response.ok) throw new Error(`Weather provider responded ${response.status}`);
  const data = await response.json();
  if (!data?.hourly?.time) throw new Error('Provider returned no hourly forecast');
  return data.hourly as HourlyData;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 200, headers: corsHeaders });
  try {
    if (req.method !== 'POST') return json({ success: false, error: { message: 'Use POST.' } }, 405);

    const body = await req.json().catch(() => null);
    const latitude = Number(body?.latitude);
    const longitude = Number(body?.longitude);
    if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90 || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
      return json({ success: false, error: { message: 'A valid latitude and longitude are required.' } }, 400);
    }

    const rawTimestamps: unknown = body?.timestamps;
    const now = Date.now();
    let targets: number[] = [];
    if (Array.isArray(rawTimestamps) && rawTimestamps.length) {
      targets = rawTimestamps.map((value) => Date.parse(String(value))).filter((t) => !Number.isNaN(t));
    }
    if (!targets.length) {
      const forecastHours = Number(body?.forecast_hours);
      const offset = Number.isFinite(forecastHours) ? Math.min(48, Math.max(0, forecastHours)) : 0;
      targets = [now + offset * 3600000];
    }

    const hourly = await fetchHourly(latitude, longitude);
    const forecast = targets
      .sort((a, b) => a - b)
      .map((targetMs) => {
        const snapshot = snapshotAt(hourly, targetMs);
        const risk = snapshot.forecast_available
          ? combinedRisk(classifyWind(snapshot.wind_speed_mph), classifyRain(snapshot.rain_in_per_hour), classifySnow(snapshot.snow_in_per_hour))
          : null;
        return { ...snapshot, risk };
      });

    return json({ success: true, latitude, longitude, forecast });
  } catch {
    return json({ success: false, error: { code: 'WEATHER_UNAVAILABLE', message: 'Weather provider is unavailable.' } }, 502);
  }
});
