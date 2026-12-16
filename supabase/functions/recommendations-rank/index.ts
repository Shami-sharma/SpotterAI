const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

type JsonRecord = Record<string, unknown>;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
}

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function checkpointsFor(route: JsonRecord): JsonRecord[] {
  return Array.isArray(route.checkpoints) ? route.checkpoints.filter(isRecord) : [];
}

function hasNoTravel(route: JsonRecord): boolean {
  const stats = isRecord(route.statistics) ? route.statistics : {};
  const noTravelMiles = Number(stats.no_travel_miles ?? 0);
  const checkpoints = checkpointsFor(route);
  return noTravelMiles > 0 || checkpoints.some((c) => c?.risk === 'NO_TRAVEL') || route?.safety_status === 'NO_TRAVEL';
}

function hasCompleteForecast(route: JsonRecord): boolean {
  const statistics = isRecord(route.statistics) ? route.statistics : {};
  const checkpoints = checkpointsFor(route);
  return Number(statistics.unknown_miles ?? 0) === 0
    && checkpoints.every((checkpoint) => checkpoint?.forecast_available !== false && checkpoint?.risk !== 'UNKNOWN');
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 200, headers: corsHeaders });
  try {
    if (req.method !== 'POST') return json({ success: false, error: { message: 'Use POST.' } }, 405);

    const parsedBody: unknown = await req.json().catch(() => null);
    const body = isRecord(parsedBody) ? parsedBody : {};
    const routes = Array.isArray(body.routes) ? body.routes.filter(isRecord) : [];
    if (!routes.length) return json({ success: false, error: { message: 'At least one route is required.' } }, 400);

    const ranked = [...routes].sort((a, b) => {
      const aIncomplete = hasCompleteForecast(a) ? 0 : 1;
      const bIncomplete = hasCompleteForecast(b) ? 0 : 1;
      if (aIncomplete !== bIncomplete) return aIncomplete - bIncomplete;
      const aNoTravel = hasNoTravel(a) ? 1 : 0;
      const bNoTravel = hasNoTravel(b) ? 1 : 0;
      if (aNoTravel !== bNoTravel) return aNoTravel - bNoTravel;
      const aStats = a?.statistics ?? {};
      const bStats = b?.statistics ?? {};
      const aSevere = Number(aStats.severe_miles ?? 0);
      const bSevere = Number(bStats.severe_miles ?? 0);
      if (aSevere !== bSevere) return aSevere - bSevere;
      const aHigh = Number(aStats.high_miles ?? 0);
      const bHigh = Number(bStats.high_miles ?? 0);
      if (aHigh !== bHigh) return aHigh - bHigh;
      const aAvg = Number(aStats.average_risk_score ?? 0);
      const bAvg = Number(bStats.average_risk_score ?? 0);
      if (aAvg !== bAvg) return aAvg - bAvg;
      return Number(a?.duration_minutes ?? 0) - Number(b?.duration_minutes ?? 0);
    });

    const completeRoutes = ranked.filter(hasCompleteForecast);
    const safeRoutes = completeRoutes.filter((route) => !hasNoTravel(route));
    const allHaveNoTravel = completeRoutes.length > 0 && safeRoutes.length === 0;
    const recommended = safeRoutes[0] ?? completeRoutes[0] ?? null;

    const rankings = ranked.map((route, index) => ({
      rank: index + 1,
      route_id: route?.id,
      route_name: route?.name ?? route?.id,
      forecast_complete: hasCompleteForecast(route),
      contains_no_travel: hasNoTravel(route),
      severe_miles: route?.statistics?.severe_miles ?? 0,
      high_miles: route?.statistics?.high_miles ?? 0,
      average_risk_score: route?.statistics?.average_risk_score ?? 0,
      duration_minutes: route?.duration_minutes ?? 0,
    }));

    const incompleteRoutes = ranked.filter((route) => !hasCompleteForecast(route));
    const noTravelRoutes = completeRoutes.filter(hasNoTravel).map((route) => route?.id);
    const warnings: string[] = [];
    if (incompleteRoutes.length) {
      warnings.push(completeRoutes.length
        ? 'Routes with incomplete forecast data are excluded from recommendation.'
        : 'No routes have complete forecast data; recommendation withheld.');
    }
    if (noTravelRoutes.length) {
      warnings.push(allHaveNoTravel
        ? 'All fully forecasted routes contain No Travel segments.'
        : 'No Travel routes are excluded from recommendation.');
    }
    const reason = !completeRoutes.length
      ? 'No route has complete forecast data; no route is recommended.'
      : allHaveNoTravel
        ? 'All fully forecasted routes contain No Travel segments; no route is considered safe.'
        : 'Lowest severe exposure, then high-risk exposure, average risk, and travel time.';

    return json({
      success: true,
      recommendation: {
        route_id: recommended?.id ?? null,
        reason,
        rankings,
        safety_warnings: warnings,
        comparison_statistics: ranked.map((route) => ({
          route_id: route?.id,
          distance_miles: route?.distance_miles ?? 0,
          duration_minutes: route?.duration_minutes ?? 0,
          statistics: route?.statistics ?? {},
        })),
        all_routes_have_no_travel: allHaveNoTravel,
      },
    });
  } catch {
    return json({ success: false, error: { message: 'Ranking failed unexpectedly.' } }, 500);
  }
});
