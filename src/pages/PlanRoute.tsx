import { ArrowLeft, CheckCircle2, Info, ShieldAlert } from 'lucide-react';
import { RouteForm } from '@/components/routes/RouteForm';
import { RouteCard } from '@/components/routes/RouteCard';
import { RouteRecommendation } from '@/components/routes/RouteRecommendation';
import type { Route, RouteSearchInput } from '@/types/route';

interface PlanRouteProps { routes: Route[]; selectedRoute: Route; form: RouteSearchInput; onFormChange: (form: RouteSearchInput) => void; onSearch: () => void; onRouteSelect: (route: Route) => void; loading: boolean; onBack: () => void; }

export function PlanRoute({ routes, selectedRoute, form, onFormChange, onSearch, onRouteSelect, loading, onBack }: PlanRouteProps) {
  return <div className="subpage"><button className="back-link" onClick={onBack}><ArrowLeft size={15} />Back to dashboard</button><div className="page-heading subpage-heading"><div><span className="eyebrow">Plan a route</span><h1>Build a safer trip plan</h1><p>Tell us about the next load and we’ll scan the corridor for weather exposure.</p></div></div><RouteForm value={form} onChange={onFormChange} onSubmit={onSearch} loading={loading} /><div className="planning-info"><div><CheckCircle2 size={17} /><span><strong>Weather-aware scoring</strong>Every route is scored against wind, rain, and snow checkpoints.</span></div><div><ShieldAlert size={17} /><span><strong>Load-sensitive rules</strong>Heavy loads receive stricter wind recommendations.</span></div><div><Info size={17} /><span><strong>48-hour visibility</strong>Plan around the full forecast window, not just current conditions.</span></div></div><div className="section-header route-section-header"><div><span className="eyebrow">Analysis complete</span><h2>Recommended alternatives</h2></div><span className="section-helper">{routes.length} routes found</span></div><div className="route-card-grid">{routes.map((route) => <RouteCard key={route.id} route={route} recommended={route.id === routes[0].id} selected={route.id === selectedRoute.id} onSelect={() => onRouteSelect(route)} />)}</div><RouteRecommendation route={routes[0]} onView={() => onRouteSelect(routes[0])} /></div>;
}
