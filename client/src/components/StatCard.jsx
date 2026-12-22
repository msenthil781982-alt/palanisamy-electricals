import React from 'react';

const ACCENTS = {
  cyan: {
    ring: 'hover:border-cyan-400/50',
    iconBg: 'bg-cyan-500/12 text-cyan-600 dark:text-cyan-300 border-cyan-500/25',
    bar: 'from-cyan-400 to-sky-500',
    glow: 'bg-cyan-400/10',
  },
  amber: {
    ring: 'hover:border-amber-400/50',
    iconBg: 'bg-amber-500/12 text-amber-600 dark:text-amber-300 border-amber-500/25',
    bar: 'from-amber-400 to-orange-500',
    glow: 'bg-amber-400/10',
  },
  violet: {
    ring: 'hover:border-violet-400/50',
    iconBg: 'bg-violet-500/12 text-violet-600 dark:text-violet-300 border-violet-500/25',
    bar: 'from-violet-400 to-purple-500',
    glow: 'bg-violet-400/10',
  },
  emerald: {
    ring: 'hover:border-emerald-400/50',
    iconBg: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-300 border-emerald-500/25',
    bar: 'from-emerald-400 to-teal-500',
    glow: 'bg-emerald-400/10',
  },
  rose: {
    ring: 'hover:border-rose-400/50',
    iconBg: 'bg-rose-500/12 text-rose-600 dark:text-rose-300 border-rose-500/25',
    bar: 'from-rose-400 to-red-500',
    glow: 'bg-rose-400/10',
  },
};

export function StatCard({ title, value, subtitle, icon: Icon, accent = 'cyan', onClick }) {
  const a = ACCENTS[accent] || ACCENTS.cyan;
  const Wrapper = onClick ? 'button' : 'div';
  return (
    <Wrapper
      onClick={onClick}
      className={`energy-card ${a.ring} p-5 text-left overflow-hidden group w-full ${
        onClick ? 'cursor-pointer hover:-translate-y-0.5' : ''
      }`}
    >
      <div className={`absolute -top-10 -right-10 w-28 h-28 rounded-full blur-2xl pointer-events-none ${a.glow}`} />
      <div className={`absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r ${a.bar} opacity-75`} />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500 dark:text-slate-400 truncate">
            {title}
          </p>
          <p className="mt-2 font-display font-bold text-2xl xl:text-[26px] text-slate-900 dark:text-white tracking-tight truncate">
            {value}
          </p>
          {subtitle && (
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 truncate">{subtitle}</p>
          )}
        </div>
        {Icon && (
          <div className={`flex-shrink-0 w-11 h-11 rounded-xl border flex items-center justify-center transition-transform duration-200 group-hover:scale-105 ${a.iconBg}`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>
    </Wrapper>
  );
}

export default StatCard;

