import { useEffect, useMemo, useState } from 'react';
import { Layers3, LocateFixed, Map as MapIcon, Maximize2, Minimize2 } from 'lucide-react';
import { MapContainer, Polyline, TileLayer, useMap } from 'react-leaflet';
import type { Checkpoint, Route } from '@/types/route';
import { CheckpointMarker } from './CheckpointMarker';
import { CheckpointDetails } from '@/components/weather/CheckpointDetails';

interface RouteMapProps {
  routes: Route[];
  selectedRoute: Route | null;
  onRouteSelect: (route: Route) => void;
}

function MapViewport({ routes }: { routes: Route[] }) {
  const map = useMap();
  const points = useMemo(() => routes.flatMap((route) => route.coordinates), [routes]);
  useEffect(() => {
    if (points.length) map.fitBounds(points, { padding: [26, 26] });
  }, [map, points]);
  return null;
}

export function RouteMap({ routes, selectedRoute, onRouteSelect }: RouteMapProps) {
  const [activeCheckpoint, setActiveCheckpoint] = useState<Checkpoint | null>(null);
  const [mapLayer, setMapLayer] = useState<'weather' | 'roads'>('weather');
  const [expanded, setExpanded] = useState(false);
  const activeRoute = selectedRoute ?? routes[0];

  if (!activeRoute) {
    return (
      <section className="map-card">
        <div className="map-header"><div><span className="eyebrow">Live corridor view</span><h2>Weather along your route</h2></div></div>
        <div className="map-stage"><p>No route geometry available. Enter a route to begin.</p></div>
      </section>
    );
  }

  return (
    <section className={`map-card ${expanded ? 'map-card-expanded' : ''}`}>
      <div className="map-header">
        <div><span className="eyebrow">Live corridor view</span><h2>Weather along your route</h2></div>
        <div className="map-controls">
          <button className={`map-control ${mapLayer === 'weather' ? 'active' : ''}`} onClick={() => setMapLayer('weather')}><Layers3 size={15} />Weather</button>
          <button className={`map-control ${mapLayer === 'roads' ? 'active' : ''}`} onClick={() => setMapLayer('roads')}><MapIcon size={15} />Roads</button>
          <button className="map-icon-button" onClick={() => setExpanded((value) => !value)} aria-label={expanded ? 'Minimize map' : 'Expand map'}>{expanded ? <Minimize2 size={16} /> : <Maximize2 size={16} />}</button>
        </div>
      </div>
      <div className="map-stage">
        <MapContainer center={[43.2, -90.6]} zoom={6} scrollWheelZoom={false} zoomControl={false} className={`route-map ${mapLayer === 'roads' ? 'map-roads' : ''}`}>
          <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          <MapViewport routes={routes} />
          {routes.map((route) => (
            <Polyline
              key={route.id}
              positions={route.coordinates}
              pathOptions={{
                color: route.color,
                weight: route.id === activeRoute.id ? 6 : 3,
                opacity: route.id === activeRoute.id ? 1 : 0.52,
                dashArray: route.id === activeRoute.id ? undefined : '8 9',
              }}
              eventHandlers={{ click: () => onRouteSelect(route) }}
            />
          ))}
          {routes.flatMap((route) => route.checkpoints.map((checkpoint) => (
            <CheckpointMarker key={checkpoint.id} checkpoint={checkpoint} onSelect={setActiveCheckpoint} />
          )))}
        </MapContainer>
        <div className="map-legend">
          <div className="legend-title">Route layers</div>
          {routes.map((route) => (
            <button key={route.id} className={`legend-row ${activeRoute.id === route.id ? 'active' : ''}`} onClick={() => onRouteSelect(route)}>
              <span className="legend-line" style={{ background: route.color }} />
              <span>{route.name}</span>
              {activeRoute.id === route.id && <LocateFixed size={13} />}
            </button>
          ))}
        </div>
        {activeCheckpoint && <div className="map-selection"><CheckpointDetails checkpoint={activeCheckpoint} /></div>}
      </div>
      <div className="map-footer">
        <div className="map-footer-summary">
          <span className="route-line-dot" style={{ background: activeRoute.color }} />
          <div><strong>{activeRoute.name}</strong><span>{activeRoute.distanceMiles} miles · {Math.floor(activeRoute.travelMinutes / 60)}h {activeRoute.travelMinutes % 60}m</span></div>
        </div>
      </div>
    </section>
  );
}
