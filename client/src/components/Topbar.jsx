import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Menu, Sun, Moon, Plus, ShoppingCart, Bell } from 'lucide-react';
import { useTheme } from '../hooks/useTheme';
import { useAuth } from '../hooks/useAuth';

const PAGE_META = {
  '/': { title: 'Command Dashboard', subtitle: 'Live inventory, sales performance & power alerts' },
  '/products': { title: 'Product Catalog', subtitle: 'Manage SKUs, pricing, images & stock thresholds' },
  '/categories': { title: 'Electrical Categories', subtitle: 'Organize wires, lights, switchgear & accessories' },
  '/stock': { title: 'Stock Control Center', subtitle: 'Stock In, Stock Out, adjustments & movement audit' },
  '/sales': { title: 'Sales & Billing', subtitle: 'Create invoices with automatic stock deduction' },
  '/suppliers': { title: 'Supplier Directory', subtitle: 'Distributors, contacts & products supplied' },
  '/purchases': { title: 'Purchase Orders', subtitle: 'Record supplier deliveries & replenish stock' },
  '/reports': { title: 'Reports & Analytics', subtitle: 'Financial insights, valuation & CSV exports' },
  '/users': { title: 'Team & Access Control', subtitle: 'Manage Admin and Staff permissions' },
  '/settings': { title: 'Settings & Profile', subtitle: 'Account details, security & display preferences' },
};

export function Topbar({ onMenuClick, alertCount = 0 }) {
  const { isDark, toggleTheme } = useTheme();
  const { can } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const meta = PAGE_META[location.pathname] || {
    title: 'PALANISAMMY ELECTRICALS',
    subtitle: 'Smart Inventory System',
  };

  return (
    <header className="no-print sticky top-0 z-10 h-16 flex items-center justify-between gap-4 px-4 sm:px-6 border-b border-slate-200/80 dark:border-cyan-400/12 bg-white/80 dark:bg-navy-900/75 backdrop-blur-xl">
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onMenuClick}
          className="lg:hidden rounded-xl p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-navy-800"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="min-w-0">
          <h1 className="font-display font-bold text-base sm:text-lg text-slate-900 dark:text-white truncate">
            {meta.title}
          </h1>
          <p className="hidden sm:block text-xs text-slate-500 dark:text-slate-400 truncate">
            {meta.subtitle}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-2.5 flex-shrink-0">
        {can('canManageSales') && (
          <button
            onClick={() => navigate('/sales?new=1')}
            className="hidden md:inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-navy-950 bg-gradient-to-r from-cyan-400 to-cyan-300 hover:from-cyan-300 hover:to-amber-200 shadow-glow-cyan transition-all"
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            New Sale
          </button>
        )}
        {can('canManageProducts') && (
          <button
            onClick={() => navigate('/products?new=1')}
            className="hidden xl:inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold border border-amber-400/40 bg-amber-500/10 text-amber-700 dark:text-amber-300 hover:bg-amber-500/20 transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Product
          </button>
        )}

        <button
          onClick={() => navigate('/stock?tab=alerts')}
          title="Stock Alerts"
          className="relative rounded-xl p-2 border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-800/80 text-slate-600 dark:text-slate-300 hover:border-amber-400/50 transition-colors"
        >
          <Bell className="w-4 h-4" />
          {alertCount > 0 && (
            <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-amber-500 text-[9px] font-bold text-navy-950 flex items-center justify-center shadow">
              {alertCount > 9 ? '9+' : alertCount}
            </span>
          )}
        </button>

        <button
          onClick={toggleTheme}
          title={`Switch to ${isDark ? 'light' : 'dark'} mode`}
          className="rounded-xl p-2 border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-800/80 text-slate-600 dark:text-cyan-300 hover:border-cyan-400/50 transition-colors"
        >
          {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>
    </header>
  );
}

export default Topbar;

