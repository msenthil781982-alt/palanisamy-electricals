import React from 'react';

const STYLES = {
  in_stock: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  low_stock: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/35',
  out_of_stock: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/35',
  paid: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  pending: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/35',
  partial: 'bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/35',
  stock_in: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  purchase: 'bg-cyan-500/12 text-cyan-700 dark:text-cyan-300 border-cyan-500/30',
  initial: 'bg-violet-500/12 text-violet-700 dark:text-violet-300 border-violet-500/30',
  stock_out: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/35',
  sale: 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/30',
  adjustment: 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/30',
  admin: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/35',
  staff: 'bg-cyan-500/12 text-cyan-700 dark:text-cyan-300 border-cyan-500/30',
};

const LABELS = {
  in_stock: 'In Stock',
  low_stock: 'Low Stock',
  out_of_stock: 'Out of Stock',
  paid: 'Paid',
  pending: 'Pending',
  partial: 'Partial',
  stock_in: 'Stock In',
  stock_out: 'Stock Out',
  adjustment: 'Adjustment',
  sale: 'Sale',
  purchase: 'Purchase',
  initial: 'Opening Stock',
  admin: 'Admin',
  staff: 'Staff',
};

export function StatusBadge({ status, label }) {
  const cls = STYLES[status] || 'bg-slate-500/12 text-slate-600 dark:text-slate-300 border-slate-400/30';
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${cls}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-80" />
      {label || LABELS[status] || status}
    </span>
  );
}

export default StatusBadge;

