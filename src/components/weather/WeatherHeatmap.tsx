import { useMemo, useState } from 'react';
import { Droplets, Snowflake, Wind } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { WeatherLayer, WeatherSnapshot } from '@/types/weather';
import { RiskBadge } from './RiskBadge';
import { WeatherSlider } from './WeatherSlider';

interface WeatherHeatmapProps { snapshots: WeatherSnapshot[]; }

export function WeatherHeatmap({ snapshots }: WeatherHeatmapProps) {
  const [layer, setLayer] = useState<WeatherLayer>('wind');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const activeIndex = Math.min(selectedIndex, Math.max(snapshots.length - 1, 0));
  const selected = snapshots[activeIndex];
  const chartData = useMemo(() => snapshots.map((snapshot) => ({
    ...snapshot,
    value: !snapshot.forecastAvailable
      ? null
      : layer === 'wind'
        ? snapshot.windMph
        : layer === 'rain'
          ? snapshot.rainInPerHour === null ? null : Math.round(snapshot.rainInPerHour * 100)
          : snapshot.snowInPerHour === null ? null : Math.round(snapshot.snowInPerHour * 100),
  })), [layer, snapshots]);

  if (!selected) {
    return <section className="heatmap-card heatmap-empty"><div className="eyebrow">Corridor conditions</div><h2>Weather heatmap</h2><p>Loading the latest forecast across your trip corridor...</p><div className="loading-bar"><span /></div></section>;
  }
  const layerLabel = layer === 'wind' ? 'Wind speed' : layer === 'rain' ? 'Rain intensity' : 'Snow intensity';
  const value = layer === 'wind'
    ? selected.windMph
    : layer === 'rain'
      ? selected.rainInPerHour
      : selected.snowInPerHour;
  const formattedValue = value === null
    ? 'Unavailable'
    : layer === 'wind'
      ? `${value} mph`
      : `${value.toFixed(layer === 'rain' ? 2 : 1)} in/hr`;
  return <section className="heatmap-card"><div className="section-header heatmap-header"><div><span className="eyebrow">Corridor conditions</span><h2>Weather heatmap</h2><p>Forecast intensity across the full trip corridor.</p></div><div className="layer-switcher">{([['wind', Wind, 'Wind'], ['rain', Droplets, 'Rain'], ['snow', Snowflake, 'Snow']] as const).map(([id, Icon, label]) => <button key={id} className={layer === id ? 'active' : ''} onClick={() => setLayer(id)}><Icon size={15} />{label}</button>)}</div></div><div className="heatmap-summary"><div className="heatmap-summary-main"><div className="weather-big-icon"><Wind size={20} /></div><div><span>{layerLabel} at {selected.label}</span><strong>{formattedValue}</strong></div></div><RiskBadge risk={selected.risk} /></div><div className="chart-wrap"><ResponsiveContainer width="100%" height={180}><AreaChart data={chartData} margin={{ top: 8, right: 10, left: -18, bottom: 0 }}><defs><linearGradient id="weatherFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#4d8dff" stopOpacity={0.34} /><stop offset="100%" stopColor="#4d8dff" stopOpacity={0.02} /></linearGradient></defs><CartesianGrid vertical={false} stroke="#e7edf3" strokeDasharray="3 4" /><XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: '#8391a1', fontSize: 10 }} interval={1} /><YAxis tickLine={false} axisLine={false} tick={{ fill: '#8391a1', fontSize: 10 }} /><Tooltip contentStyle={{ border: '1px solid #e3eaf0', borderRadius: 10, boxShadow: '0 8px 24px rgba(15, 36, 58, .08)', fontSize: 12 }} formatter={(tooltipValue: number) => [layer === 'wind' ? `${tooltipValue} mph` : `${(tooltipValue / 100).toFixed(2)} in/hr`, layerLabel]} /><Area type="monotone" dataKey="value" stroke="#4d8dff" strokeWidth={2.5} fill="url(#weatherFill)" activeDot={{ r: 5, fill: '#fff', stroke: '#4d8dff', strokeWidth: 3 }} /></AreaChart></ResponsiveContainer></div><WeatherSlider snapshots={snapshots} selectedIndex={activeIndex} onChange={setSelectedIndex} /></section>;
}
