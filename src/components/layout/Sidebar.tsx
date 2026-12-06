import { BarChart3, ChevronDown, CloudSun, Compass, LayoutDashboard, Map, Settings, Truck, X } from 'lucide-react';

type Page = 'dashboard' | 'plan' | 'comparison' | 'weather' | 'settings';

interface SidebarProps {
  currentPage: Page;
  onNavigate: (page: Page) => void;
  open: boolean;
  onClose: () => void;
}

const navItems: { id: Page; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'plan', label: 'Plan a route', icon: Map },
  { id: 'comparison', label: 'Route comparison', icon: BarChart3 },
  { id: 'weather', label: 'Weather forecast', icon: CloudSun },
];

export function Sidebar({ currentPage, onNavigate, open, onClose }: SidebarProps) {
  return (
    <aside className={`sidebar ${open ? 'sidebar-open' : ''}`}>
      <div className="sidebar-brand">
        <div className="brand-mark"><Compass size={21} strokeWidth={2.5} /></div>
        <div>
          <div className="brand-name">spotter<span>.ai</span></div>
          <div className="brand-subtitle">weather-aware routing</div>
        </div>
        <button className="icon-button sidebar-close" onClick={onClose} aria-label="Close menu"><X size={19} /></button>
      </div>

      <div className="workspace-switcher">
        <div className="workspace-avatar">NR</div>
        <div className="workspace-copy"><strong>Northstar Logistics</strong><span>Operations team</span></div>
        <ChevronDown size={15} className="muted-icon" />
      </div>

      <div className="nav-label">Workspace</div>
      <nav className="main-nav" aria-label="Main navigation">
        {navItems.map(({ id, label, icon: Icon }) => (
          <button key={id} className={`nav-item ${currentPage === id ? 'active' : ''}`} onClick={() => { onNavigate(id); onClose(); }}>
            <Icon size={18} strokeWidth={currentPage === id ? 2.5 : 2} />
            <span>{label}</span>
            {id === 'weather' && <span className="nav-dot" />}
          </button>
        ))}
      </nav>

      <div className="nav-label nav-label-spaced">Manage</div>
      <nav className="main-nav">
        <button className={`nav-item ${currentPage === 'settings' ? 'active' : ''}`} onClick={() => { onNavigate('settings'); onClose(); }}><Settings size={18} /><span>Settings</span></button>
      </nav>

      <div className="sidebar-footer">
        <div className="upgrade-card"><div className="upgrade-icon"><Truck size={17} /></div><strong>Route intelligence</strong><p>Weather data synced 2 min ago</p><div className="upgrade-bar"><span /></div></div>
        <div className="sidebar-user"><div className="avatar avatar-sm">JD</div><div><strong>Jordan Davis</strong><span>Fleet manager</span></div><ChevronDown size={14} className="muted-icon" /></div>
      </div>
    </aside>
  );
}

export type { Page };
