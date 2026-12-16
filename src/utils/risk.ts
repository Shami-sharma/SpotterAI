import type { RiskLevel } from '@/types/route';

export function riskTone(risk: RiskLevel): string {
  return {
    Low: 'risk-low',
    Moderate: 'risk-moderate',
    High: 'risk-high',
    Severe: 'risk-severe',
    'No Travel': 'risk-no-travel',
    Unknown: 'risk-unknown',
  }[risk];
}

