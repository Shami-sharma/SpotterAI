const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

const RISK_SCORE: Record<string, number> = { LOW: 0, MODERATE: 1, HIGH: 2, SEVERE: 3, NO_TRAVEL: 4 };

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
}

function hasNoTravel(route: any): boolean {
  const stats = route?.statistics ?? {};
  const noTravelMiles = Number(stats.no_travel_miles ?? 0);
  const checkpoints: any[] = Array.isArray(route?.checkpoints) ? route.checkpoints : [];
  return noTravelMiles > 0 || checkpoints.some((c) => c?.risk === 'NO_TRAVEL') || route?.safety_status === 'NO_TRAVEL';
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 200, headers: corsHeaders });
  try {
    if (req.method !== 'POST') return json({ success: false, error: { message: 'Use POST.' } }, 405);

    const body = await req.json().catch(() => null);
    const routes: any[] = Array.isArray(body?.routes) ? body.routes : [];
    if (!routes.length) return json({ success: false, error: { message: 'At least one route is required.' } }, 400);

    const ranked = [...routes].sort((a, b) => {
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

    const safeRoutes = ranked.filter((route) => !hasNoTravel(route));
    const allHaveNoTravel = safeRoutes.length === 0;
    const recommended = safeRoutes[0] ?? ranked[0];

    const rankings = ranked.map((route, index) => ({
      rank: index + 1,
      route_id: route?.id,
      route_name: route?.name ?? route?.id,
      contains_no_travel: hasNoTravel(route),
      severe_miles: route?.statistics?.severe_miles ?? 0,
      high_miles: route?.statistics?.high_miles ?? 0,
      average_risk_score: route?.statistics?.average_risk_score ?? 0,
      duration_minutes: route?.duration_minutes ?? 0,
    }));

    const noTravelRoutes = ranked.filter(hasNoTravel).map((route) => route?.id);
    const warnings: string[] = noTravelRoutes.length
      ? [allHaveNoTravel ? 'All routes contain No Travel segments.' : 'No Travel routes are excluded from recommendation.']
      : [];
    const reason = allHaveNoTravel
      ? 'All routes contain No Travel segments; no route is considered safe.'
      : 'Lowest severe exposure, then high-risk exposure, average risk, and travel time.';

    return json({
      success: true,
      recommendation: {
        route_id: recommended?.id,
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
  } catch (_error) {
    return json({ success: false, error: { message: 'Ranking failed unexpectedly.' } }, 500);
  }
});
