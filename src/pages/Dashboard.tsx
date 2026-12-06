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

interface DashboardProps { routes: Route[]; selectedRoute: Route; weather: WeatherSnapshot[]; form: RouteSearchInput; onFormChange: (form: RouteSearchInput) => void; onSearch: () => void; onRouteSelect: (route: Route) => void; loading: boolean; onPlanRoute: () => void; }

export function Dashboard({ routes, selectedRoute, weather, form, onFormChange, onSearch, onRouteSelect, loading, onPlanRoute }: DashboardProps) {
  return <div className="dashboard-page"><div className="page-heading"><div><span className="eyebrow">Monday, December 6, 2026</span><h1>Good morning, Jordan</h1><p>Here’s what the road looks like today.</p></div><button className="secondary-button" onClick={onPlanRoute}><CalendarClock size={16} />Plan a new route <ArrowUpRight size={15} /></button></div>
    <WeatherOverview snapshots={weather} selectedRoute={selectedRoute} origin={form.origin} destination={form.destination} />
    <div className="metric-grid"><div className="metric-card"><div className="metric-icon metric-blue"><Truck size={18} /></div><div><span>Active trips</span><strong>24</strong><small className="trend-up">+8.2% <em>vs last week</em></small></div></div><div className="metric-card"><div className="metric-icon metric-green"><ShieldCheck size={18} /></div><div><span>Routes protected</span><strong>92%</strong><small className="trend-up">+4.6% <em>vs last week</em></small></div></div><div className="metric-card"><div className="metric-icon metric-amber"><Wind size={18} /></div><div><span>Weather alerts</span><strong>03</strong><small className="trend-neutral">2 need attention</small></div></div><div className="metric-card"><div className="metric-icon metric-sky"><CloudSun size={18} /></div><div><span>Avg. risk score</span><strong>1.8<span className="metric-out-of"> / 5</span></strong><small className="trend-up">-12.4% <em>vs last week</em></small></div></div></div>
    <RouteForm value={form} onChange={onFormChange} onSubmit={onSearch} loading={loading} />
    <div className="section-header route-section-header"><div><span className="eyebrow">Weather-aware alternatives</span><h2>Today’s route options</h2><p>Three ways to get from {form.origin} to {form.destination}.</p></div><button className="text-button" onClick={() => onRouteSelect(selectedRoute)}>View all routes <ChevronRight size={15} /></button></div>
    <div className="route-card-grid">{routes.map((route) => <RouteCard key={route.id} route={route} recommended={route.id === routes[0].id} selected={route.id === selectedRoute.id} onSelect={() => onRouteSelect(route)} />)}</div>
    <RouteRecommendation route={routes[0]} onView={() => onRouteSelect(routes[0])} />
    <RouteMap routes={routes} selectedRoute={selectedRoute} onRouteSelect={onRouteSelect} />
    <div className="dashboard-lower-grid"><WeatherHeatmap snapshots={weather} /><RouteComparison routes={routes} onSelect={onRouteSelect} /></div>
  </div>;
}
