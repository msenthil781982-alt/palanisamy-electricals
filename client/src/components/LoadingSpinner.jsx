import React from 'react';

export function LoadingSpinner({ label = 'Loading data...', fullScreen = false }) {
  const inner = (
    <div className="flex flex-col items-center justify-center gap-3 py-12">
      <div className="relative w-11 h-11">
        <div className="absolute inset-0 rounded-full border-2 border-cyan-500/20" />
        <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-cyan-400 border-r-amber-400 animate-spin" />
      </div>
      {label && <p className="text-xs font-medium text-slate-500 dark:text-slate-400 tracking-wide">{label}</p>}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 dark:bg-navy-950">
        {inner}
      </div>
    );
  }
  return inner;
}

export default LoadingSpinner;

