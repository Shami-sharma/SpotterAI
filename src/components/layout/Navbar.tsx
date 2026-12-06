import { Bell, Menu, Search, SunMedium } from 'lucide-react';

interface NavbarProps { onMenuOpen: () => void; }

export function Navbar({ onMenuOpen }: NavbarProps) {
  return (
    <header className="topbar">
      <button className="icon-button mobile-menu" onClick={onMenuOpen} aria-label="Open menu"><Menu size={21} /></button>
      <div className="breadcrumb"><span>Operations</span><span className="breadcrumb-separator">/</span><strong>Route intelligence</strong></div>
      <div className="topbar-actions">
        <div className="search-box"><Search size={16} /><input aria-label="Search routes" placeholder="Search routes, drivers..." /></div>
        <div className="weather-pill"><SunMedium size={17} /><span>68°</span><small>Chicago</small></div>
        <button className="icon-button notification-button" aria-label="Notifications"><Bell size={18} /><span className="notification-dot" /></button>
        <div className="avatar">JD</div>
      </div>
    </header>
  );
}
