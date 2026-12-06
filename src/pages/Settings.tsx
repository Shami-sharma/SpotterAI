import { Bell, ChevronRight, Gauge, LockKeyhole, Palette, UserRound } from 'lucide-react';

const settings = [{ icon: UserRound, title: 'Profile & team', detail: 'Manage your account and workspace members' }, { icon: Bell, title: 'Alert preferences', detail: 'Choose when Spotter should notify your team' }, { icon: Gauge, title: 'Risk thresholds', detail: 'Customize route scoring and load rules' }, { icon: Palette, title: 'Appearance', detail: 'Theme, density, and map display preferences' }];

export function Settings() {
  return <div className="subpage settings-page"><div className="page-heading subpage-heading"><div><span className="eyebrow">Workspace controls</span><h1>Settings</h1><p>Keep your routing workspace tuned to the way your fleet operates.</p></div></div><section className="settings-card"><div className="section-header"><div><h2>Workspace settings</h2><p>Northstar Logistics</p></div><span className="settings-secure"><LockKeyhole size={14} />Admin access</span></div><div className="settings-list">{settings.map(({ icon: Icon, title, detail }) => <button className="settings-row" key={title}><div className="settings-row-icon"><Icon size={18} /></div><div><strong>{title}</strong><span>{detail}</span></div><ChevronRight size={17} /></button>)}</div></section></div>;
}
