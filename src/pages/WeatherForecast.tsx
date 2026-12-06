import { CloudRain, Snowflake, Wind, Zap } from 'lucide-react';
import { WeatherHeatmap } from '@/components/weather/WeatherHeatmap';
import { RiskBadge } from '@/components/weather/RiskBadge';
import type { WeatherSnapshot } from '@/types/weather';

interface WeatherForecastProps { weather: WeatherSnapshot[]; }

export function WeatherForecast({ weather }: WeatherForecastProps) {
  return <div className="subpage"><div className="page-heading subpage-heading"><div><span className="eyebrow">Weather center</span><h1>Forecast intelligence</h1><p>See how conditions change across your active trip corridors.</p></div><div className="forecast-status"><span className="status-dot" />Forecast synced <strong>2 min ago</strong></div></div><WeatherHeatmap snapshots={weather} /><div className="weather-guidance"><div className="section-header"><div><span className="eyebrow">Decision support</span><h2>Risk thresholds at a glance</h2></div><span className="section-helper">Applied to every route</span></div><div className="guidance-grid"><div className="guidance-card"><div className="guidance-icon wind"><Wind size={18} /></div><div><strong>Wind</strong><span>Gusts above 35 mph raise the risk score.</span></div><RiskBadge risk="High" compact /></div><div className="guidance-card"><div className="guidance-icon rain"><CloudRain size={18} /></div><div><strong>Rain</strong><span>Heavy rain above 0.50 in/hr is severe.</span></div><RiskBadge risk="Severe" compact /></div><div className="guidance-card"><div className="guidance-icon snow"><Snowflake size={18} /></div><div><strong>Snow</strong><span>Accumulation above 2.0 in/hr is severe.</span></div><RiskBadge risk="Severe" compact /></div><div className="guidance-card"><div className="guidance-icon alert"><Zap size={18} /></div><div><strong>Load rule</strong><span>45+ mph winds with 30,000+ lbs means no travel.</span></div><RiskBadge risk="No Travel" compact /></div></div></div></div>;
}
