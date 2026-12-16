import { ArrowDown, ArrowUp, Minus } from 'lucide-react';
import type { Route } from '@/types/route';
import { RiskBadge } from '@/components/weather/RiskBadge';

interface RouteComparisonProps { routes: Route[]; onSelect: (route: Route) => void; }

export function RouteComparison({ routes, onSelect }: RouteComparisonProps) {
  return <section className="comparison-card"><div className="section-header"><div><span className="eyebrow">Side-by-side view</span><h2>Compare route exposure</h2></div><span className="section-helper">Updated just now</span></div><div className="comparison-table-wrap"><table className="comparison-table"><thead><tr><th>Route</th><th>Distance</th><th>Travel time</th><th>Severe miles</th><th>High-risk miles</th><th>Avg. risk</th><th>Status</th><th /></tr></thead><tbody>{routes.map((route, index) => <tr key={route.id} onClick={() => onSelect(route)}><td><div className="table-route"><span className="route-line-dot" style={{ background: route.color }} /><div><strong>{route.name}</strong><small>{route.forecastComplete && index === 0 ? 'Recommended' : route.label}</small></div></div></td><td>{route.distanceMiles} mi</td><td>{Math.floor(route.travelMinutes / 60)}h {route.travelMinutes % 60}m</td><td><span className={route.severeMiles > 0 ? 'value-alert' : 'value-good'}>{route.severeMiles} mi {route.severeMiles > 0 ? <ArrowUp size={13} /> : <Minus size={13} />}</span></td><td>{route.highRiskMiles} mi</td><td><strong>{route.averageRisk == null ? '--' : route.averageRisk.toFixed(1)}</strong> / 4</td><td><RiskBadge risk={route.safetyStatus} compact /></td><td><button className="table-open" aria-label={`Open ${route.name}`}><ArrowDown size={15} /></button></td></tr>)}</tbody></table></div></section>;
}
