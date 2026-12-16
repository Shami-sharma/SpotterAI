const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

const RISK_SCORE: Record<string, number> = { LOW: 0, MODERATE: 1, HIGH: 2, SEVERE: 3, NO_TRAVEL: 4 };
const MILES_PER_METER = 1 / 1609.344;
const EARTH_RADIUS_MILES = 3958.7613;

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
  const valid = risks.filter((risk) => risk in RISK_SCORE);
  return valid.length ? valid.reduce((a, b) => (RISK_SCORE[b] > RISK_SCORE[a] ? b : a)) : 'LOW';
}

function applyLoadRule(risk: string, windMph: number | null, loadLbs: number): string {
  if (windMph === null) return risk;
  let required = risk;
  if (windMph >= 55) required = 'NO_TRAVEL';
  else if (windMph >= 45 && loadLbs > 30000) required = 'NO_TRAVEL';
  else if (windMph >= 35 && windMph < 45 && loadLbs > 40000 && (RISK_SCORE[risk] ?? -1) < RISK_SCORE.SEVERE) required = 'SEVERE';
  return (RISK_SCORE[required] ?? -1) > (RISK_SCORE[risk] ?? -1) ? required : risk;
}

function haversineMiles(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const phi1 = (lat1 * Math.PI) / 180;
  const phi2 = (lat2 * Math.PI) / 180;
  const dPhi = ((lat2 - lat1) * Math.PI) / 180;
  const dLambda = ((lon2 - lon1) * Math.PI) / 180;
  const a = Math.sin(dPhi / 2) ** 2 + Math.cos(phi1) * Math.cos(phi2) * Math.sin(dLambda / 2) ** 2;
  return 2 * EARTH_RADIUS_MILES * Math.asin(Math.min(1, Math.sqrt(a)));
}

function interpolateCoordinate(coordinates: [number, number][], targetMiles: number): { lon: number; lat: number; actual: number } | null {
  if (!coordinates.length) return null;
  if (targetMiles <= 0) return { lon: coordinates[0][0], lat: coordinates[0][1], actual: 0 };
  let cumulative = 0;
  for (let i = 1; i < coordinates.length; i++) {
    const [lon1, lat1] = coordinates[i - 1];
    const [lon2, lat2] = coordinates[i];
    const segment = haversineMiles(lat1, lon1, lat2, lon2);
    if (cumulative + segment >= targetMiles) {
      const fraction = segment === 0 ? 0 : (targetMiles - cumulative) / segment;
      return { lon: lon1 + (lon2 - lon1) * fraction, lat: lat1 + (lat2 - lat1) * fraction, actual: targetMiles };
    }
    cumulative += segment;
  }
  const [lon, lat] = coordinates[coordinates.length - 1];
  return { lon, lat, actual: cumulative };
}

async function fetchJson(url: string, init?: RequestInit): Promise<unknown> {
  const response = await fetch(url, init);
  if (!response.ok) throw new Error(`${new URL(url).host} responded ${response.status}`);
  return response.json();
}

async function geocode(query: string): Promise<[number, number]> {
  const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
  url.searchParams.set('name', query);
  url.searchParams.set('count', '1');
  url.searchParams.set('language', 'en');
  url.searchParams.set('format', 'json');
  const data = await fetchJson(url.toString());
  const results = isRecord(data) && Array.isArray(data.results)
    ? data.results.filter(isRecord)
    : [];
  const result = results[0];
  if (!result) throw new Error(`No geocoding result found for '${query}'.`);
  const longitude = Number(result.longitude);
  const latitude = Number(result.latitude);
  if (!Number.isFinite(longitude) || !Number.isFinite(latitude)) {
    throw new Error(`Geocoding provider returned invalid coordinates for '${query}'.`);
  }
  return [longitude, latitude];
}

interface HourlyData {
  time?: string[];
  temperature_2m?: (number | null)[];
  precipitation?: (number | null)[];
  snowfall?: (number | null)[];
  wind_speed_10m?: (number | null)[];
}

interface WeatherCheckpoint {
  id: string;
  route_id: string;
  name: string;
  latitude: number;
  longitude: number;
  distance_from_origin_miles: number;
  estimated_arrival_time: string;
  miles: number;
  coordinates: [number, number];
  wind_mph: number | null;
  rain_in_per_hour: number | null;
  snow_in_per_hour: number | null;
  temperature_f: number | null;
  forecast_available: boolean;
  forecast_timestamp: string | null;
  wind_risk: string;
  rain_risk: string;
  snow_risk: string;
  risk: string;
  summary: string;
}

interface GeneratedRoute {
  id: string;
  name: string;
  distance_miles: number;
  duration_minutes: number;
  eta: string;
  geometry: [number, number][];
  checkpoints: WeatherCheckpoint[];
  statistics: ReturnType<typeof calculateStatistics>;
  safety_status: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isStringSeries(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function isNumberSeries(value: unknown): value is (number | null)[] {
  return Array.isArray(value) && value.every((item) => item === null || typeof item === 'number');
}

function isCoordinateArray(value: unknown): value is [number, number][] {
  return Array.isArray(value) && value.every(
    (coordinate) => Array.isArray(coordinate)
      && coordinate.length === 2
      && typeof coordinate[0] === 'number'
      && typeof coordinate[1] === 'number',
  );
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
  const data = await fetchJson(url.toString());
  if (!isRecord(data) || !isRecord(data.hourly) || !isStringSeries(data.hourly.time)) {
    throw new Error('Provider returned no hourly forecast');
  }
  const hourly = data.hourly;
  return {
    time: hourly.time,
    temperature_2m: isNumberSeries(hourly.temperature_2m) ? hourly.temperature_2m : undefined,
    precipitation: isNumberSeries(hourly.precipitation) ? hourly.precipitation : undefined,
    snowfall: isNumberSeries(hourly.snowfall) ? hourly.snowfall : undefined,
    wind_speed_10m: isNumberSeries(hourly.wind_speed_10m) ? hourly.wind_speed_10m : undefined,
  };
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

function weatherAt(hourly: HourlyData, targetMs: number) {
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

function calculateStatistics(totalDistanceMiles: number, checkpoints: WeatherCheckpoint[]) {
  const totals: Record<string, number> = { LOW: 0, MODERATE: 0, HIGH: 0, SEVERE: 0, NO_TRAVEL: 0, UNKNOWN: 0 };
  let previous = 0;
  let unknownMiles = 0;
  for (const checkpoint of checkpoints) {
    const segment = Math.max(0, Number(checkpoint.distance_from_origin_miles) - previous);
    totals[checkpoint.risk] += segment;
    if (!checkpoint.forecast_available) unknownMiles += segment;
    previous = Number(checkpoint.distance_from_origin_miles);
  }
  const finalSegment = Math.max(0, totalDistanceMiles - previous);
  if (finalSegment > 0 && checkpoints.length) {
    const lastCheckpoint = checkpoints[checkpoints.length - 1];
    totals[lastCheckpoint.risk] += finalSegment;
    if (!lastCheckpoint.forecast_available) unknownMiles += finalSegment;
  }

  const riskMiles = Object.values(totals).reduce((a, b) => a + b, 0);
  if (riskMiles < totalDistanceMiles) {
    totals.LOW += totalDistanceMiles - riskMiles;
  } else if (riskMiles > totalDistanceMiles) {
    const scale = totalDistanceMiles / riskMiles;
    for (const key of Object.keys(totals)) totals[key] *= scale;
  }

  const score = totalDistanceMiles && !unknownMiles
    ? Object.entries(totals).reduce((sum, [risk, miles]) => risk === 'UNKNOWN' ? sum : sum + miles * RISK_SCORE[risk], 0) / totalDistanceMiles
    : null;
  let maxRisk = unknownMiles > 0 ? 'UNKNOWN' : 'LOW';
  for (const risk of ['MODERATE', 'HIGH', 'SEVERE', 'NO_TRAVEL']) {
    if (totals[risk] > 0) maxRisk = risk;
  }
  return {
    low_miles: Math.round(totals.LOW * 100) / 100,
    moderate_miles: Math.round(totals.MODERATE * 100) / 100,
    high_miles: Math.round(totals.HIGH * 100) / 100,
    severe_miles: Math.round(totals.SEVERE * 100) / 100,
    no_travel_miles: Math.round(totals.NO_TRAVEL * 100) / 100,
    unknown_miles: Math.round(unknownMiles * 100) / 100,
    average_risk_score: score === null ? null : Math.round(score * 100) / 100,
    maximum_risk_category: maxRisk,
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 200, headers: corsHeaders });
  try {
    if (req.method !== 'POST') return json({ success: false, error: { message: 'Use POST.' } }, 405);

    const parsedBody: unknown = await req.json().catch(() => null);
    const body = isRecord(parsedBody) ? parsedBody : {};
    const origin = String(body?.origin ?? '').trim();
    const destination = String(body?.destination ?? '').trim();
    const loadWeight = Number(body?.load_weight);
    const spacing = Number(body?.checkpoint_spacing_miles ?? 25);

    if (!origin || !destination) return json({ success: false, error: { message: 'Origin and destination are required.' } }, 400);
    if (origin.toLowerCase() === destination.toLowerCase()) {
      return json({ success: false, error: { message: 'Origin and destination must be different.' } }, 400);
    }
    if (!Number.isFinite(loadWeight) || loadWeight < 1 || loadWeight > 100000) {
      return json({ success: false, error: { message: 'Load weight must be between 1 and 100000 lbs.' } }, 400);
    }
    if (![10, 25, 50].includes(spacing)) {
      return json({ success: false, error: { message: 'Spacing must be 10, 25, or 50 miles.' } }, 400);
    }

    const departureMs = Date.parse(`${body?.departure_date}T${body?.departure_time}:00Z`);
    if (Number.isNaN(departureMs)) return json({ success: false, error: { message: 'A valid departure date and time are required.' } }, 400);
    const now = Date.now();
    if (departureMs < now - 5 * 60000) return json({ success: false, error: { message: 'Departure time cannot be in the past.' } }, 400);
    if (departureMs > now + 48 * 3600000) {
      return json({ success: false, error: { message: 'Departure time must be within the 48-hour forecast range.' } }, 400);
    }

    const [originPoint, destinationPoint] = await Promise.all([geocode(origin), geocode(destination)]);
    const coordinatesParam = `${originPoint[0]},${originPoint[1]};${destinationPoint[0]},${destinationPoint[1]}`;
    const routingData = await fetchJson(
      `https://router.project-osrm.org/route/v1/driving/${coordinatesParam}?alternatives=true&steps=false&geometries=geojson&overview=full`,
    );
    const providerRoutes = isRecord(routingData) && Array.isArray(routingData.routes)
      ? routingData.routes.filter(isRecord)
      : [];
    if (!isRecord(routingData) || routingData.code !== 'Ok' || !providerRoutes.length) {
      return json({ success: false, error: { code: 'PROVIDER_UNAVAILABLE', message: 'Routing provider returned no usable routes.' } }, 502);
    }

    const routes: GeneratedRoute[] = [];
    let index = 0;
    for (const providerRoute of providerRoutes.slice(0, 3)) {
      const geometry = isRecord(providerRoute.geometry) ? providerRoute.geometry.coordinates : null;
      if (!isCoordinateArray(geometry) || !geometry.length) continue;
      index += 1;

      const distanceMiles = Number(providerRoute.distance) * MILES_PER_METER;
      const durationMinutes = Number(providerRoute.duration) / 60;
      const routeId = `route_${index}`;
      const spacingList: number[] = [];
      for (let miles = spacing; miles < distanceMiles; miles += spacing) spacingList.push(miles);
      if (!spacingList.length || Math.abs(distanceMiles - spacingList[spacingList.length - 1]) > 0.1) {
        spacingList.push(distanceMiles);
      }

      const routeHourly = await fetchHourly(originPoint[1], originPoint[0]);
      const checkpoints: WeatherCheckpoint[] = [];
      let checkpointIndex = 0;
      for (const checkpointDistance of spacingList) {
        checkpointIndex += 1;
        const point = interpolateCoordinate(geometry, checkpointDistance);
        if (!point) continue;
        const progress = distanceMiles ? point.actual / distanceMiles : 0;
        const arrivalMs = departureMs + durationMinutes * progress * 60000;
        const weather = weatherAt(routeHourly, arrivalMs);
        const wind = weather.wind_speed_mph;
        const rain = weather.rain_in_per_hour;
        const snow = weather.snow_in_per_hour;
        const risk = weather.forecast_available
          ? applyLoadRule(combinedRisk(classifyWind(wind), classifyRain(rain), classifySnow(snow)), wind, loadWeight)
          : applyLoadRule('UNKNOWN', wind, loadWeight);
        checkpoints.push({
          id: `${routeId}_checkpoint_${checkpointIndex}`,
          route_id: routeId,
          name: `Checkpoint ${checkpointIndex}`,
          latitude: point.lat,
          longitude: point.lon,
          distance_from_origin_miles: Math.round(point.actual * 100) / 100,
          estimated_arrival_time: new Date(arrivalMs).toISOString(),
          miles: Math.round(point.actual * 100) / 100,
          coordinates: [point.lat, point.lon],
          wind_mph: wind,
          rain_in_per_hour: rain,
          snow_in_per_hour: snow,
          temperature_f: weather.temperature_f,
          forecast_available: weather.forecast_available,
          forecast_timestamp: weather.timestamp,
          wind_risk: classifyWind(wind),
          rain_risk: classifyRain(rain),
          snow_risk: classifySnow(snow),
          risk,
          summary: weather.forecast_available ? `${risk} weather risk` : 'Forecast unavailable.',
        });
      }

      const statistics = calculateStatistics(distanceMiles, checkpoints);
      routes.push({
        id: routeId,
        name: `Route ${String.fromCharCode(64 + index)}`,
        distance_miles: Math.round(distanceMiles * 100) / 100,
        duration_minutes: Math.round(durationMinutes * 10) / 10,
        eta: new Date(departureMs + durationMinutes * 60000).toISOString(),
        geometry,
        checkpoints,
        statistics,
        safety_status: statistics.maximum_risk_category,
      });
    }

    if (!routes.length) {
      return json({ success: false, error: { code: 'PROVIDER_UNAVAILABLE', message: 'The routing provider returned no route geometry.' } }, 502);
    }

    return json({ success: true, routes, recommendation: { route_id: routes[0].id, reason: 'See /recommendations/rank/ for full ranking.' } });
  } catch {
    return json({ success: false, error: { code: 'PROVIDER_UNAVAILABLE', message: 'Routing or weather provider is unavailable.' } }, 502);
  }
});
