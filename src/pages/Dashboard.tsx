import { ArrowUpRight, CalendarClock, ChevronRight, CloudSun, ShieldCheck, Truck, Wind } from 'lucide-react';
import { RouteCard } from '@/components/routes/RouteCard';
import { RouteForm } from '@/components/routes/RouteForm';
import { RouteMap } from '@/components/map/RouteMap';
import { RouteRecommendation } from '@/components/routes/RouteRecommendation';
import { RouteComparison } from '@/components/routes/RouteComparison';
import { WeatherHeatmap } from '@/components/weather/WeatherHeatmap';
import { WeatherOverview } from '@/components/weather/WeatherOverview';
import type { Route, RouteSearchInput } from '@/types/route';
import type { WeatherSnapshot } from '@/types/weather';

interface DashboardProps {
  routes: Route[];
  selectedRoute: Route | null;
  weather: WeatherSnapshot[];
  form: RouteSearchInput;
  onFormChange: (form: RouteSearchInput) => void;
  onSearch: () => void;
  onRouteSelect: (route: Route) => void;
  loading: boolean;
  onPlanRoute: () => void;
  error?: string | null;
}

export function Dashboard({ routes, selectedRoute, weather, form, onFormChange, onSearch, onRouteSelect, loading, onPlanRoute, error }: DashboardProps) {
  const recommendedRoute = routes.find((route) => route.forecastComplete);
  const activeRoute = selectedRoute ?? recommendedRoute ?? null;

  return (
    <div className="dashboard-page">
      {error && <div className="api-error" role="alert">{error}</div>}
      <div className="page-heading">
        <div><span className="eyebrow">Weather-aware operations</span><h1>Good morning, Jordan</h1><p>Here’s what the road looks like today.</p></div>
        <button className="secondary-button" onClick={onPlanRoute}><CalendarClock size={16} />Plan a new route <ArrowUpRight size={15} /></button>
      </div>
      <WeatherOverview snapshots={weather} selectedRoute={activeRoute} origin={form.origin} destination={form.destination} />
      <div className="metric-grid">
        <div className="metric-card"><div className="metric-icon metric-blue"><Truck size={18} /></div><div><span>Active trips</span><strong>{routes.length}</strong><small className="trend-neutral">Current route alternatives</small></div></div>
        <div className="metric-card"><div className="metric-icon metric-green"><ShieldCheck size={18} /></div><div><span>Routes protected</span><strong>{routes.length}</strong><small className="trend-neutral">Weather-aware routes</small></div></div>
        <div className="metric-card"><div className="metric-icon metric-amber"><Wind size={18} /></div><div><span>Weather alerts</span><strong>{routes.reduce((count, route) => count + (route.safetyStatus === 'Severe' || route.safetyStatus === 'No Travel' ? 1 : 0), 0)}</strong><small className="trend-neutral">Severe or no-travel alternatives</small></div></div>
        <div className="metric-card"><div className="metric-icon metric-sky"><CloudSun size={18} /></div><div><span>Avg. risk score</span><strong>{activeRoute?.averageRisk == null ? '--' : activeRoute.averageRisk.toFixed(1)}<span className="metric-out-of"> / 4</span></strong><small className="trend-neutral">Selected route</small></div></div>
      </div>
      <RouteForm value={form} onChange={onFormChange} onSubmit={onSearch} loading={loading} />
      <div className="section-header route-section-header">
        <div><span className="eyebrow">Weather-aware alternatives</span><h2>Route options</h2><p>{routes.length ? `Ways to get from ${form.origin} to ${form.destination}.` : 'Enter a route to retrieve live alternatives.'}</p></div>
        {routes.length > 0 && <button className="text-button" onClick={() => activeRoute && onRouteSelect(activeRoute)}>View all routes <ChevronRight size={15} /></button>}
      </div>
      {routes.length > 0 ? (
        <>
          <div className="route-card-grid">
            {routes.map((route) => (
              <RouteCard key={route.id} route={route} recommended={route.id === recommendedRoute?.id} selected={route.id === activeRoute?.id} onSelect={() => onRouteSelect(route)} />
            ))}
          </div>
          {recommendedRoute && <RouteRecommendation route={recommendedRoute} onView={() => onRouteSelect(recommendedRoute)} />}
          <RouteMap routes={routes} selectedRoute={activeRoute} onRouteSelect={onRouteSelect} />
          <div className="dashboard-lower-grid"><WeatherHeatmap snapshots={weather} /><RouteComparison routes={routes} onSelect={onRouteSelect} /></div>
        </>
      ) : (
        <div className="api-empty">No routes loaded yet. Submit the route planner to retrieve alternatives.</div>
      )}
    </div>
  );
}
