import { AlertTriangle, CircleHelp, OctagonAlert, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { RiskLevel } from '@/types/route';
import { riskTone } from '@/utils/risk';

const riskIcons = { Low: ShieldCheck, Moderate: AlertTriangle, High: ShieldAlert, Severe: OctagonAlert, 'No Travel': OctagonAlert, Unknown: CircleHelp };

interface RiskBadgeProps { risk: RiskLevel; compact?: boolean; }

export function RiskBadge({ risk, compact = false }: RiskBadgeProps) {
  const Icon = riskIcons[risk];
  return <span className={`risk-badge ${riskTone(risk)} ${compact ? 'risk-badge-compact' : ''}`}><Icon size={compact ? 13 : 14} />{risk}</span>;
}
