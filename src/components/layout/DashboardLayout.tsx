import { useState, type ReactNode } from 'react';
import { Navbar } from './Navbar';
import { Sidebar, type Page } from './Sidebar';

interface DashboardLayoutProps {
  children: ReactNode;
  currentPage: Page;
  onNavigate: (page: Page) => void;
}

export function DashboardLayout({ children, currentPage, onNavigate }: DashboardLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  return <div className="app-shell"><Sidebar currentPage={currentPage} onNavigate={onNavigate} open={sidebarOpen} onClose={() => setSidebarOpen(false)} /><div className="main-shell"><Navbar onMenuOpen={() => setSidebarOpen(true)} /><main className="page-content">{children}</main></div>{sidebarOpen && <button className="sidebar-overlay" onClick={() => setSidebarOpen(false)} aria-label="Close menu" />}</div>;
}
