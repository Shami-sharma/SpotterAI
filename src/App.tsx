import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import type { Page } from '@/components/layout/Sidebar';
import { Dashboard } from '@/pages/Dashboard';
import { PlanRoute } from '@/pages/PlanRoute';
import { WeatherForecast } from '@/pages/WeatherForecast';
import { Settings } from '@/pages/Settings';
import { getWeatherForecast } from '@/services/weatherService';
import { findSafeRoutes, getRecommendedRoute } from '@/services/routeService';
import type { Route, RouteSearchInput } from '@/types/route';
import type { WeatherSnapshot } from '@/types/weather';

const initialForm: RouteSearchInput = {
  origin: '',
  destination: '',
  departureDate: new Date().toISOString().slice(0, 10),
  departureTime: '09:00',
  loadWeight: 42000,
};

function App() {
  const [page, setPage] = useState<Page>('dashboard');
  const [form, setForm] = useState<RouteSearchInput>(initialForm);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [selectedRoute, setSelectedRoute] = useState<Route | null>(null);
  const [weather, setWeather] = useState<WeatherSnapshot[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getWeatherForecast(40.7128, -74.006)
      .then(setWeather)
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : 'Weather forecast is unavailable.'));
  }, []);

  const handleSearch = async () => {
    setLoading(true);
    setError(null);
    try {
      const results = await findSafeRoutes(form);
      const recommendedRoute = getRecommendedRoute(results);
      const notices: string[] = [];
      setRoutes(results);
      setSelectedRoute(recommendedRoute ?? null);
      if (!recommendedRoute) {
        notices.push('No route has complete forecast data; a recommendation is withheld.');
      }
      if (results[0]?.checkpoints[0]) {
        const checkpoint = results[0].checkpoints[0];
        if (checkpoint.latitude !== undefined && checkpoint.longitude !== undefined) {
          try {
            const forecast = await getWeatherForecast(checkpoint.latitude, checkpoint.longitude);
            setWeather(forecast);
          } catch (reason: unknown) {
            const detail = reason instanceof Error ? ` ${reason.message}` : '';
            notices.push(`Route alternatives loaded, but the point forecast is unavailable.${detail}`);
          }
        }
      }
      if (notices.length) setError(notices.join(' '));
    } catch (reason) {
      setRoutes([]);
      setSelectedRoute(null);
      setError(reason instanceof Error ? reason.message : 'Unable to plan routes.');
    } finally {
      setLoading(false);
    }
  };

  const sharedProps = {
    routes,
    selectedRoute,
    form,
    onFormChange: setForm,
    onSearch: handleSearch,
    onRouteSelect: setSelectedRoute,
    loading,
  };
  const content = page === 'dashboard'
    ? <Dashboard {...sharedProps} weather={weather} onPlanRoute={() => setPage('plan')} error={error} />
    : page === 'plan'
      ? <PlanRoute {...sharedProps} onBack={() => setPage('dashboard')} error={error} />
      : page === 'weather'
        ? <WeatherForecast weather={weather} error={error} />
        : page === 'comparison'
          ? <Dashboard {...sharedProps} weather={weather} onPlanRoute={() => setPage('plan')} error={error} />
          : <Settings />;

  return <DashboardLayout currentPage={page} onNavigate={setPage}>{content}</DashboardLayout>;
}

export default App;
