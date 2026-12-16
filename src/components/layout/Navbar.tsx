import { Bell, Menu, Search, SunMedium } from 'lucide-react';

interface NavbarProps {
  onMenuOpen: () => void;
  temperatureF?: number | null;
  syncedAt?: number | null;
}

function minutesAgo(syncedAt: number | null | undefined): string {
  if (!syncedAt) return 'not synced';
  const minutes = Math.max(0, Math.round((Date.now() - syncedAt) / 60000));
  if (minutes === 0) return 'just now';
  if (minutes === 1) return '1 min ago';
  return `${minutes} min ago`;
}

export function Navbar({ onMenuOpen, temperatureF, syncedAt }: NavbarProps) {
  return (
    <header className="topbar">
      <button className="icon-button mobile-menu" onClick={onMenuOpen} aria-label="Open menu"><Menu size={21} /></button>
      <div className="breadcrumb"><span>Operations</span><span className="breadcrumb-separator">/</span><strong>Route intelligence</strong></div>
      <div className="topbar-actions">
        <div className="search-box"><Search size={16} /><input aria-label="Search routes" placeholder="Search routes, drivers..." /></div>
        <div className="weather-pill">
          <SunMedium size={17} />
          {temperatureF !== null && temperatureF !== undefined
            ? <><span>{Math.round(temperatureF)}°</span><small>{minutesAgo(syncedAt)}</small></>
            : <small>weather unavailable</small>}
        </div>
        <button className="icon-button notification-button" aria-label="Notifications"><Bell size={18} /><span className="notification-dot" /></button>
        <div className="avatar">JD</div>
      </div>
    </header>
  );
}
