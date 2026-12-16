import { ChevronLeft, ChevronRight, Clock3 } from 'lucide-react';
import type { WeatherSnapshot } from '@/types/weather';

interface WeatherSliderProps { snapshots: WeatherSnapshot[]; selectedIndex: number; onChange: (index: number) => void; }

export function WeatherSlider({ snapshots, selectedIndex, onChange }: WeatherSliderProps) {
  const selected = snapshots[selectedIndex];
  return <div className="weather-slider"><div className="slider-heading"><div><Clock3 size={15} /><span>Forecast window</span></div><strong>Next 48 hours</strong></div><div className="slider-track-wrap"><button className="slider-arrow" onClick={() => onChange(Math.max(0, selectedIndex - 1))} disabled={selectedIndex === 0} aria-label="Previous forecast"><ChevronLeft size={17} /></button><div className="slider-content"><input aria-label="Forecast time" type="range" min="0" max={snapshots.length - 1} value={selectedIndex} onChange={(event) => onChange(Number(event.target.value))} /><div className="slider-labels">{snapshots.map((snapshot, index) => <button key={snapshot.hour} className={index === selectedIndex ? 'active' : ''} onClick={() => onChange(index)}>{snapshot.label}</button>)}</div></div><button className="slider-arrow" onClick={() => onChange(Math.min(snapshots.length - 1, selectedIndex + 1))} disabled={selectedIndex === snapshots.length - 1} aria-label="Next forecast"><ChevronRight size={17} /></button></div><div className="selected-forecast"><span>Showing conditions for</span><strong>{selected.label}</strong><span className="forecast-divider" /><span>{selected.windMph === null ? 'Wind unavailable' : `${selected.windMph} mph wind`} · {selected.risk} risk</span></div></div>;
}
