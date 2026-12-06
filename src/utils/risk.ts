import type { RiskLevel } from '@/types/route';

export function riskTone(risk: RiskLevel): string {
  return {
    Low: 'risk-low',
    Moderate: 'risk-moderate',
    High: 'risk-high',
    Severe: 'risk-severe',
    'No Travel': 'risk-no-travel',
  }[risk];
}

export function riskFromWeather(windMph: number, rainInPerHour: number, snowInPerHour: number): RiskLevel {
  if (windMph >= 55 || rainInPerHour > 1 || snowInPerHour > 3) return 'No Travel';
  if (windMph >= 45 || rainInPerHour >= 0.5 || snowInPerHour >= 2) return 'Severe';
  if (windMph >= 35 || rainInPerHour >= 0.25 || snowInPerHour >= 1) return 'High';
  if (windMph >= 25 || rainInPerHour >= 0.1 || snowInPerHour >= 0.5) return 'Moderate';
  return 'Low';
}
