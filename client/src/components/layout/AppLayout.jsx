import {
  Activity,
  AlertOctagon,
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  LogOut,
  Menu,
  Server,
  Settings,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.jsx';
import { useToast } from '../../hooks/useToast.jsx';

const NAV_ITEMS = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/services', label: 'Services', icon: Server },
  { to: '/incidents', label: 'Incidents', icon: AlertOctagon },
  { to: '/activity', label: 'Activity Logs', icon: Activity },
  { to: '/settings', label: 'Account Settings', icon: Settings },
];

export function AppLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const handleLogout = async () => {
    try {
      await logout();
      toast.info('Signed out');
      navigate('/login');
    } catch {
      toast.error('Failed to sign out');
    }
  };

  const renderNavLinks = (isMobile = false) => (
    <nav className="flex-1 space-y-1 px-2.5 py-4" aria-label="Primary navigation">
      {NAV_ITEMS.map(({ to, label, icon, end }) => {
        const IconComponent = icon;
        return (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => isMobile && setMobileOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-md px-3 min-h-[44px] text-sm font-medium transition-colors duration-150 ${
                isActive
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                  : 'text-[#94A3B8] hover:bg-[#161E2E] hover:text-[#F8FAFC] border border-transparent'
              }`
            }
            title={collapsed && !isMobile ? label : undefined}
          >
            <IconComponent className="h-4 w-4 shrink-0" />
            {(!collapsed || isMobile) && <span className="truncate">{label}</span>}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-[100dvh] bg-[#0B0F17] text-[#F8FAFC] flex flex-col md:flex-row">
      {/* Mobile Header */}
      <header className="flex md:hidden items-center justify-between border-b border-[#1F2937] bg-[#111827] px-4 h-14 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
            <Activity className="h-4 w-4" />
          </div>
          <span className="font-semibold tracking-tight text-[#F8FAFC]">OpsPulse</span>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Open navigation menu"
          className="flex h-11 w-11 items-center justify-center rounded-md text-[#94A3B8] hover:bg-[#161E2E] hover:text-[#F8FAFC]"
        >
          <Menu className="h-5 w-5" />
        </button>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-64 flex-col border-r border-[#1F2937] bg-[#111827]">
            <div className="flex h-14 items-center justify-between border-b border-[#1F2937] px-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
                  <Activity className="h-4 w-4" />
                </div>
                <span className="font-semibold tracking-tight">OpsPulse</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="flex h-11 w-11 items-center justify-center rounded-md text-[#94A3B8] hover:text-[#F8FAFC]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderNavLinks(true)}
            <div className="border-t border-[#1F2937] p-3">
              <div className="mb-2 px-2">
                <p className="truncate text-xs font-medium text-[#F8FAFC]">{user?.name}</p>
                <p className="truncate text-[11px] text-[#64748B]">{user?.email}</p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-2.5 rounded-md px-3 min-h-[44px] text-sm text-[#94A3B8] hover:bg-[#161E2E] hover:text-red-400"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:flex flex-col border-r border-[#1F2937] bg-[#111827] shrink-0 transition-[width] duration-150 ${
          collapsed ? 'w-[68px]' : 'w-60'
        }`}
      >
        <div className="flex h-14 items-center justify-between border-b border-[#1F2937] px-3.5">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
              <Activity className="h-4 w-4" />
            </div>
            {!collapsed && (
              <span className="font-semibold tracking-tight text-[#F8FAFC] truncate">OpsPulse</span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[#64748B] hover:bg-[#161E2E] hover:text-[#F8FAFC]"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        {renderNavLinks(false)}

        <div className="border-t border-[#1F2937] p-2.5">
          {!collapsed && (
            <div className="mb-2 px-2.5">
              <p className="truncate text-xs font-medium text-[#F8FAFC]">{user?.name}</p>
              <p className="truncate text-[11px] text-[#64748B]">{user?.email}</p>
            </div>
          )}
          <button
            type="button"
            onClick={handleLogout}
            title={collapsed ? 'Sign out' : undefined}
            className="flex w-full items-center gap-3 rounded-md px-3 min-h-[44px] text-sm text-[#94A3B8] hover:bg-[#161E2E] hover:text-red-400 transition-colors duration-150"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Sign out</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0">
        <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
