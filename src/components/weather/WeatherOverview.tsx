import { ArrowUpRight, CloudRain, CloudSun, Navigation, ShieldCheck, Wind } from 'lucide-react';
import type { Route } from '@/types/route';
import type { WeatherSnapshot } from '@/types/weather';
import { RiskBadge } from './RiskBadge';

interface WeatherOverviewProps {
  snapshots: WeatherSnapshot[];
  selectedRoute: Route;
  origin: string;
  destination: string;
}

export function WeatherOverview({ snapshots, selectedRoute, origin, destination }: WeatherOverviewProps) {
  const current = snapshots[0];
  const hasForecast = Boolean(current);
  const wind = current?.windMph ?? 18;
  const rain = current?.rainInPerHour ?? 0.02;
  const risk = current?.risk ?? 'Low';

  return <section className="weather-overview"><div className="weather-overview-glow weather-overview-glow-one" /><div className="weather-overview-glow weather-overview-glow-two" /><div className="weather-overview-copy"><div className="weather-overview-kicker"><span className="live-pulse" />Live corridor conditions</div><div className="weather-route-title"><div className="weather-route-icon"><Navigation size={18} /></div><div><h2>{origin} <ArrowUpRight size={15} /> {destination}</h2><p>{hasForecast ? 'The current departure window is clear.' : 'Syncing the latest forecast for your corridor.'}</p></div></div><div className="weather-route-meta"><span><ShieldCheck size={14} />{selectedRoute.name} selected</span><span><CloudRain size={14} />Rain expected after 2 PM</span></div></div><div className="weather-overview-readout"><div className="weather-readout-icon"><CloudSun size={27} /></div><div><span>Current conditions</span><strong>68° <small>Clear</small></strong><div className="weather-overview-metrics"><span><Wind size={12} />{wind} mph</span><span><CloudRain size={12} />{rain.toFixed(2)} in/hr</span></div></div></div><div className="weather-overview-status"><span>Corridor risk</span><RiskBadge risk={risk} compact /><small>Next update in 12 min</small></div></section>;
}
