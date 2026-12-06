import { CalendarDays, Clock3, MapPin, Package, Search } from 'lucide-react';
import type { RouteSearchInput } from '@/types/route';

interface RouteFormProps { value: RouteSearchInput; onChange: (value: RouteSearchInput) => void; onSubmit: () => void; loading?: boolean; }

export function RouteForm({ value, onChange, onSubmit, loading = false }: RouteFormProps) {
  const update = (field: keyof RouteSearchInput, fieldValue: string | number) => onChange({ ...value, [field]: fieldValue });
  return <form className="route-form" onSubmit={(event) => { event.preventDefault(); onSubmit(); }}>
    <div className="form-heading"><div><span className="eyebrow">Route planner</span><h2>Find a safer way forward</h2><p>Compare routes against live weather risk before your drivers roll.</p></div><div className="form-status"><span className="status-dot" />Data refreshed <strong>2 min ago</strong></div></div>
    <div className="form-grid">
      <label className="field field-wide"><span>Origin</span><div className="input-wrap"><MapPin size={17} /><input required value={value.origin} onChange={(event) => update('origin', event.target.value)} placeholder="City or address" /></div></label>
      <label className="field field-wide"><span>Destination</span><div className="input-wrap"><MapPin size={17} /><input required value={value.destination} onChange={(event) => update('destination', event.target.value)} placeholder="City or address" /></div></label>
      <label className="field"><span>Departure date</span><div className="input-wrap"><CalendarDays size={17} /><input required type="date" value={value.departureDate} onChange={(event) => update('departureDate', event.target.value)} /></div></label>
      <label className="field"><span>Departure time</span><div className="input-wrap"><Clock3 size={17} /><input required type="time" value={value.departureTime} onChange={(event) => update('departureTime', event.target.value)} /></div></label>
      <label className="field"><span>Truck load weight</span><div className="input-wrap"><Package size={17} /><input required min="1" type="number" value={value.loadWeight} onChange={(event) => update('loadWeight', Number(event.target.value))} /><span className="input-unit">lbs</span></div></label>
      <button className="primary-button find-button" type="submit" disabled={loading}><Search size={17} />{loading ? 'Analyzing...' : 'Find safe routes'}<span className="button-arrow">→</span></button>
    </div>
  </form>;
}
