import L from 'leaflet';
import { Marker, Popup } from 'react-leaflet';
import type { Checkpoint } from '@/types/route';
import { RiskBadge } from '@/components/weather/RiskBadge';

interface CheckpointMarkerProps { checkpoint: Checkpoint; onSelect: (checkpoint: Checkpoint) => void; }

function checkpointIcon(risk: Checkpoint['risk']) {
  const color = { Low: '#23c483', Moderate: '#f4b740', High: '#f0784b', Severe: '#e05263', 'No Travel': '#8f2639', Unknown: '#708090' }[risk];
  return L.divIcon({ className: 'checkpoint-icon-wrap', html: `<span class="checkpoint-icon" style="--checkpoint-color:${color}"><span></span></span>`, iconSize: [22, 22], iconAnchor: [11, 11] });
}

export function CheckpointMarker({ checkpoint, onSelect }: CheckpointMarkerProps) {
  return <Marker position={checkpoint.coordinates} icon={checkpointIcon(checkpoint.risk)} eventHandlers={{ click: () => onSelect(checkpoint) }}><Popup><div className="map-popup"><div className="popup-top"><strong>{checkpoint.name}</strong><RiskBadge risk={checkpoint.risk} compact /></div><span className="popup-miles">Mile {checkpoint.miles}</span><div className="popup-metrics"><span><b>{checkpoint.windMph ?? 'Unavailable'}</b>{checkpoint.windMph === null ? '' : ' mph'} wind</span><span><b>{checkpoint.rainInPerHour === null ? 'Unavailable' : checkpoint.rainInPerHour.toFixed(2)}</b>{checkpoint.rainInPerHour === null ? '' : ' in/hr'} rain</span></div><p>{checkpoint.summary}</p></div></Popup></Marker>;
}
