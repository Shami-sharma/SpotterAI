import { ArrowLeft, CheckCircle2, Info, ShieldAlert } from 'lucide-react';
import { RouteForm } from '@/components/routes/RouteForm';
import { RouteCard } from '@/components/routes/RouteCard';
import { RouteRecommendation } from '@/components/routes/RouteRecommendation';
import type { Route, RouteSearchInput } from '@/types/route';

interface PlanRouteProps {
  routes: Route[];
  selectedRoute: Route | null;
  form: RouteSearchInput;
  onFormChange: (form: RouteSearchInput) => void;
  onSearch: () => void;
  onRouteSelect: (route: Route) => void;
  loading: boolean;
  onBack: () => void;
  error?: string | null;
}

export function PlanRoute({ routes, selectedRoute, form, onFormChange, onSearch, onRouteSelect, loading, onBack, error }: PlanRouteProps) {
  const recommendedRoute = routes.find((route) => route.forecastComplete);
  const activeRoute = selectedRoute ?? recommendedRoute ?? null;

  return (
    <div className="subpage">
      {error && <div className="api-error" role="alert">{error}</div>}
      <button className="back-link" onClick={onBack}><ArrowLeft size={15} />Back to dashboard</button>
      <div className="page-heading subpage-heading">
        <div><span className="eyebrow">Plan a route</span><h1>Build a safer trip plan</h1><p>Compare live weather exposure across route alternatives.</p></div>
      </div>
      <RouteForm value={form} onChange={onFormChange} onSubmit={onSearch} loading={loading} />
      <div className="planning-info">
        <div><CheckCircle2 size={17} /><span><strong>Weather-aware scoring</strong>Every route is scored against wind, rain, and snow checkpoints.</span></div>
        <div><ShieldAlert size={17} /><span><strong>Load-sensitive rules</strong>Heavy loads receive stricter wind recommendations.</span></div>
        <div><Info size={17} /><span><strong>48-hour visibility</strong>Plan within the provider forecast window.</span></div>
      </div>
      {routes.length > 0 ? (
        <>
          <div className="section-header route-section-header">
            <div><span className="eyebrow">Analysis complete</span><h2>Recommended alternatives</h2></div>
            <span className="section-helper">{routes.length} routes found</span>
          </div>
          <div className="route-card-grid">
            {routes.map((route) => (
              <RouteCard key={route.id} route={route} recommended={route.id === recommendedRoute?.id} selected={route.id === activeRoute?.id} onSelect={() => onRouteSelect(route)} />
            ))}
          </div>
          {recommendedRoute && <RouteRecommendation route={recommendedRoute} onView={() => onRouteSelect(recommendedRoute)} />}
        </>
      ) : (
        <div className="api-empty">{loading ? 'Analyzing route alternatives...' : 'Submit the form to retrieve live route alternatives.'}</div>
      )}
    </div>
  );
}
