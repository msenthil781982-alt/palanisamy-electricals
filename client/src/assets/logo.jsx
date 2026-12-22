import React from 'react';

export function BrandLogo({ compact = false, className = '' }) {
  return (
    <div className={`flex items-center gap-3 select-none ${className}`}>
      <div className="relative flex-shrink-0 w-10 h-10">
        <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full drop-shadow-[0_0_12px_rgba(34,211,238,0.45)]">
          <defs>
            <linearGradient id="peHexGrad" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#22d3ee" />
              <stop offset="55%" stopColor="#06b6d4" />
              <stop offset="100%" stopColor="#8b5cf6" />
            </linearGradient>
            <linearGradient id="peBoltGrad" x1="16" y1="8" x2="32" y2="40" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="50%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#22d3ee" />
            </linearGradient>
          </defs>
          {/* Outer Energy Hexagon */}
          <path
            d="M24 3L42 13.5V34.5L24 45L6 34.5V13.5L24 3Z"
            fill="#070e20"
            stroke="url(#peHexGrad)"
            strokeWidth="2.4"
          />
          {/* Subtle inner circuit ring */}
          <path
            d="M24 7.5L38 15.6V32.4L24 40.5L10 32.4V15.6L24 7.5Z"
            stroke="rgba(34,211,238,0.22)"
            strokeWidth="1"
            strokeDasharray="3 2"
          />
          {/* Lightning Bolt Core */}
          <path
            d="M26.8 11L15.5 26.2H23.6L20.8 37.5L33 21.8H24.8L26.8 11Z"
            fill="url(#peBoltGrad)"
          />
          {/* Corner power nodes */}
          <circle cx="24" cy="3" r="1.8" fill="#22d3ee" />
          <circle cx="42" cy="34.5" r="1.8" fill="#8b5cf6" />
          <circle cx="6" cy="34.5" r="1.8" fill="#f59e0b" />
        </svg>
      </div>
      {!compact && (
        <div className="min-w-0 leading-none">
          <div className="font-display font-bold tracking-[0.06em] text-[15px] text-slate-900 dark:text-white truncate">
            PALANISAMMY
          </div>
          <div className="flex items-center gap-1.5 mt-1">
            <span className="h-[2px] w-3 rounded-full bg-gradient-to-r from-cyan-400 to-amber-400" />
            <span className="text-[10px] font-semibold tracking-[0.22em] text-cyan-600 dark:text-cyan-400 uppercase">
              Electricals
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

export default BrandLogo;

