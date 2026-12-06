import { ArrowRight, CheckCircle2, ShieldCheck } from 'lucide-react';
import type { Route } from '@/types/route';

interface RouteRecommendationProps { route: Route; onView: () => void; }

export function RouteRecommendation({ route, onView }: RouteRecommendationProps) {
  return <section className="recommendation-card"><div className="recommendation-glow" /><div className="recommendation-icon"><ShieldCheck size={23} /></div><div className="recommendation-content"><div className="recommendation-kicker"><CheckCircle2 size={15} />SPOTTER RECOMMENDS</div><h2>{route.name}</h2><p>{route.summary} It has <strong>{route.severeMiles} severe miles</strong> and the lowest overall exposure for this departure.</p></div><button className="light-button" onClick={onView}>View route <ArrowRight size={15} /></button></section>;
}
