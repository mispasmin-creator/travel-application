import React from 'react';

export type KpiVariant = 'emerald' | 'amber' | 'rose' | 'indigo' | 'slate' | 'sky';

interface KpiCardProps {
  title: string;
  value: string | number;
  icon: React.ElementType;
  variant?: KpiVariant;
  subtext?: string;
  trend?: {
    value: string;
    isPositive?: boolean;
  };
  onClick?: () => void;
  className?: string;
}

const themeStyles: Record<
  KpiVariant,
  {
    topBar: string;
    iconBg: string;
    iconColor: string;
  }
> = {
  emerald: {
    topBar: 'bg-emerald-500',
    iconBg: 'bg-emerald-50',
    iconColor: 'text-emerald-600',
  },
  amber: {
    topBar: 'bg-amber-500',
    iconBg: 'bg-amber-50',
    iconColor: 'text-amber-600',
  },
  rose: {
    topBar: 'bg-rose-500',
    iconBg: 'bg-rose-50',
    iconColor: 'text-rose-600',
  },
  indigo: {
    topBar: 'bg-indigo-600',
    iconBg: 'bg-indigo-50',
    iconColor: 'text-indigo-600',
  },
  sky: {
    topBar: 'bg-sky-500',
    iconBg: 'bg-sky-50',
    iconColor: 'text-sky-600',
  },
  slate: {
    topBar: 'bg-slate-400',
    iconBg: 'bg-slate-100',
    iconColor: 'text-slate-600',
  },
};

export const KpiCard: React.FC<KpiCardProps> = ({
  title,
  value,
  icon: Icon,
  variant = 'indigo',
  subtext,
  trend,
  onClick,
  className = '',
}) => {
  const styles = themeStyles[variant];

  return (
    <div
      onClick={onClick}
      className={`relative overflow-hidden bg-white rounded-xl border border-slate-200 shadow-2xs p-5 hover:shadow-md hover:-translate-y-0.5 transition-all ${
        onClick ? 'cursor-pointer' : ''
      } ${className}`}
    >
      {/* Top Accent Bar */}
      <div className={`absolute top-0 left-0 right-0 h-1 ${styles.topBar}`} />

      {/* Top Row: Title in Uppercase + Icon in Tinted Container */}
      <div className="flex items-center justify-between gap-3 mb-2">
        <span className="text-xs font-semibold text-slate-500 tracking-wider uppercase">
          {title}
        </span>
        <div className={`w-10 h-10 rounded-lg ${styles.iconBg} ${styles.iconColor} flex items-center justify-center shrink-0`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>

      {/* Big Number */}
      <div className="text-2xl font-extrabold text-slate-900 leading-tight font-mono tracking-tight">
        {value}
      </div>

      {/* Footer: Micro subtext or trend delta badge */}
      {(subtext || trend) && (
        <div className="mt-2.5 flex items-center gap-2 text-xs text-slate-500">
          {trend && (
            <span
              className={`inline-flex items-center font-semibold px-1.5 py-0.5 rounded text-[10px] ${
                trend.isPositive
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-rose-50 text-rose-700'
              }`}
            >
              {trend.value}
            </span>
          )}
          {subtext && <span className="truncate text-slate-400">{subtext}</span>}
        </div>
      )}
    </div>
  );
};
