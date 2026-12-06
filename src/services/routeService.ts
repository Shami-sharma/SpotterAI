import { mockRoutes } from '@/data/mockData';
import type { Route, RouteSearchInput } from '@/types/route';

export async function findSafeRoutes(input: RouteSearchInput): Promise<Route[]> {
  void input;
  return Promise.resolve(mockRoutes);
}

export function getRecommendedRoute(routes: Route[]): Route {
  return [...routes].sort((a, b) => a.severeMiles - b.severeMiles || a.highRiskMiles - b.highRiskMiles || a.averageRisk - b.averageRisk || a.travelMinutes - b.travelMinutes)[0];
}
