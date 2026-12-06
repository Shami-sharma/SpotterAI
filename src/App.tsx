import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import type { Page } from '@/components/layout/Sidebar';
import { Dashboard } from '@/pages/Dashboard';
import { PlanRoute } from '@/pages/PlanRoute';
import { WeatherForecast } from '@/pages/WeatherForecast';
import { Settings } from '@/pages/Settings';
import { getWeatherForecast } from '@/services/weatherService';
import { findSafeRoutes, getRecommendedRoute } from '@/services/routeService';
import { mockRoutes } from '@/data/mockData';
import type { Route, RouteSearchInput } from '@/types/route';
import type { WeatherSnapshot } from '@/types/weather';

const initialForm: RouteSearchInput = { origin: 'Chicago, IL', destination: 'Minneapolis, MN', departureDate: '2026-12-06', departureTime: '09:00', loadWeight: 42000 };

function App() {
  const [page, setPage] = useState<Page>('dashboard');
  const [form, setForm] = useState<RouteSearchInput>(initialForm);
  const [routes, setRoutes] = useState<Route[]>(mockRoutes);
  const [selectedRoute, setSelectedRoute] = useState<Route>(mockRoutes[0]);
  const [weather, setWeather] = useState<WeatherSnapshot[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => { getWeatherForecast().then(setWeather); }, []);

  const handleSearch = async () => {
    setLoading(true);
    const results = await findSafeRoutes(form);
    setRoutes(results);
    setSelectedRoute(getRecommendedRoute(results));
    setLoading(false);
  };

  const handleNavigate = (nextPage: Page) => setPage(nextPage);
  const sharedProps = { routes, selectedRoute, form, onFormChange: setForm, onSearch: handleSearch, onRouteSelect: setSelectedRoute, loading };
  const content = page === 'dashboard' ? <Dashboard {...sharedProps} weather={weather} onPlanRoute={() => setPage('plan')} /> : page === 'plan' ? <PlanRoute {...sharedProps} onBack={() => setPage('dashboard')} /> : page === 'weather' ? <WeatherForecast weather={weather} /> : page === 'comparison' ? <Dashboard {...sharedProps} weather={weather} onPlanRoute={() => setPage('plan')} /> : <Settings />;

  return <DashboardLayout currentPage={page} onNavigate={handleNavigate}>{content}</DashboardLayout>;
}

export default App;
