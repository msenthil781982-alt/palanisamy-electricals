import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  Tags,
  ArrowLeftRight,
  ShoppingCart,
  Truck,
  ClipboardList,
  BarChart3,
  Users,
  Settings,
  LogOut,
  X,
  Zap,
} from 'lucide-react';
import BrandLogo from '../assets/logo';
import { useAuth } from '../hooks/useAuth';

export function Sidebar({ open, onClose, alertCount = 0 }) {
  const { user, isAdmin, can, logout } = useAuth();

  const navGroups = [
    {
      label: 'Core Operations',
      items: [
        { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
        { to: '/products', label: 'Products', icon: Package },
        { to: '/categories', label: 'Categories', icon: Tags },
        {
          to: '/stock',
          label: 'Stock Control',
          icon: ArrowLeftRight,
          badge: alertCount > 0 ? alertCount : null,
        },
        { to: '/sales', label: 'Sales & Billing', icon: ShoppingCart },
      ],
    },
    {
      label: 'Supply Chain',
      items: [
        { to: '/suppliers', label: 'Suppliers', icon: Truck },
        { to: '/purchases', label: 'Purchases', icon: ClipboardList },
        ...(can('canViewReports')
          ? [{ to: '/reports', label: 'Reports & Analytics', icon: BarChart3 }]
          : []),
      ],
    },
    {
      label: 'Administration',
      items: [
        ...(isAdmin ? [{ to: '/users', label: 'Team & Roles', icon: Users }] : []),
        { to: '/settings', label: 'Settings', icon: Settings },
      ],
    },
  ];

  return (
    <>
      {/* Mobile backdrop */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/60 dark:bg-navy-950/75 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`no-print fixed lg:sticky top-0 left-0 z-50 lg:z-20 h-screen w-[264px] flex-shrink-0 flex flex-col border-r border-slate-200 dark:border-cyan-400/15 bg-white/95 dark:bg-navy-900/95 backdrop-blur-xl transition-transform duration-200 ${
          open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Top brand header */}
        <div className="flex items-center justify-between px-5 h-16 border-b border-slate-200/80 dark:border-navy-700/80">
          <BrandLogo />
          <button
            onClick={onClose}
            className="lg:hidden rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-navy-800"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {navGroups.map((group) => (
            <div key={group.label}>
              <p className="px-3 mb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400 dark:text-slate-500">
                {group.label}
              </p>
              <div className="space-y-1">
                {group.items.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={onClose}
                    className={({ isActive }) =>
                      `group relative flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
                        isActive
                          ? 'bg-gradient-to-r from-cyan-500/18 via-cyan-400/10 to-transparent text-cyan-700 dark:text-cyan-300 border border-cyan-500/30 shadow-[inset_2px_0_0_#22d3ee]'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-navy-800/80 hover:text-slate-900 dark:hover:text-white border border-transparent'
                      }`
                    }
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <item.icon className="w-[18px] h-[18px] flex-shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.badge !== null && item.badge !== undefined && (
                      <span className="px-1.5 py-0.5 min-w-[20px] text-center rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-600 dark:text-amber-300 border border-amber-500/40">
                        {item.badge}
                      </span>
                    )}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        {/* Bottom Status & User Card */}
        <div className="p-3 border-t border-slate-200/80 dark:border-navy-700/80 space-y-2">
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-gradient-to-r from-cyan-500/10 to-violet-500/10 border border-cyan-500/15">
            <Zap className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
            <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300 truncate">
              Live MongoDB Sync Active
            </span>
          </div>
          <div className="flex items-center gap-3 px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-navy-850/90 border border-slate-200/70 dark:border-navy-700/70">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-cyan-400 to-violet-500 flex items-center justify-center font-display font-bold text-navy-950 text-sm flex-shrink-0">
              {(user?.name || 'U').charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                {user?.name}
              </p>
              <p className="text-[10px] uppercase tracking-wider font-semibold text-cyan-600 dark:text-cyan-400">
                {user?.role}
              </p>
            </div>
            <button
              onClick={logout}
              title="Sign out"
              className="rounded-lg p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;

