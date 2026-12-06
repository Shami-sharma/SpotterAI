import { ArrowUpRight } from 'lucide-react';
import type { Route } from '@/types/route';
import { RiskBadge } from '@/components/weather/RiskBadge';

interface RouteCardProps { route: Route; recommended?: boolean; selected?: boolean; onSelect: () => void; }

export function RouteCard({ route, recommended = false, selected = false, onSelect }: RouteCardProps) {
  const hours = Math.floor(route.travelMinutes / 60);
  const minutes = route.travelMinutes % 60;
  return <article className={`route-card ${selected ? 'selected' : ''}`} onClick={onSelect}>
    <div className="route-card-top"><div className="route-name-wrap"><span className="route-line-dot" style={{ background: route.color }} /><div><div className="route-card-title-row"><h3>{route.name}</h3>{recommended && <span className="recommended-tag">Best balance</span>}</div><span className="route-label">{route.label}</span></div></div><button className="card-arrow" onClick={(event) => { event.stopPropagation(); onSelect(); }} aria-label={`View ${route.name}`}><ArrowUpRight size={17} /></button></div>
    <div className="route-card-stats"><div><span>Distance</span><strong>{route.distanceMiles} <small>mi</small></strong></div><div><span>Drive time</span><strong>{hours}h {minutes}m</strong></div><div><span>ETA</span><strong>{route.eta}</strong></div></div>
    <div className="route-risk-row"><div className="risk-summary"><span className="risk-summary-label">Weather exposure</span><div className="risk-counts"><span className="count-pill count-severe"><i />{route.severeMiles} mi severe</span><span className="count-pill count-high"><i />{route.highRiskMiles} mi high</span></div></div><RiskBadge risk={route.safetyStatus} compact /></div>
    <div className="route-card-footer"><p>{route.summary}</p><button className="text-button" onClick={(event) => { event.stopPropagation(); onSelect(); }}>View route <ArrowUpRight size={14} /></button></div>
  </article>;
}
