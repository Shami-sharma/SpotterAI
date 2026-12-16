import { CloudRain, Wind } from 'lucide-react';
import type { Checkpoint } from '@/types/route';
import { RiskBadge } from './RiskBadge';

interface CheckpointDetailsProps { checkpoint: Checkpoint; }

export function CheckpointDetails({ checkpoint }: CheckpointDetailsProps) {
  return <div className="checkpoint-details"><div className="checkpoint-details-heading"><div><span className="eyebrow">Checkpoint · mile {checkpoint.miles}</span><h3>{checkpoint.name}</h3></div><RiskBadge risk={checkpoint.risk} /></div><p>{checkpoint.summary}</p><div className="checkpoint-detail-grid"><div><Wind size={15} /><span>Wind<strong>{checkpoint.windMph === null ? 'Unavailable' : `${checkpoint.windMph} mph`}</strong></span></div><div><CloudRain size={15} /><span>Rain<strong>{checkpoint.rainInPerHour === null ? 'Unavailable' : `${checkpoint.rainInPerHour.toFixed(2)} in/hr`}</strong></span></div></div></div>;
}
