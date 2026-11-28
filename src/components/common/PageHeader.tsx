import React from 'react';

interface StatPill {
  label: string;
  value: string | number;
  variant?: 'emerald' | 'amber' | 'rose' | 'indigo' | 'slate';
}

interface PageHeaderProps {
  icon: React.ElementType;
  title: string;
  description: string;
  stats?: StatPill[];
  action?: {
    label: string;
    icon?: React.ElementType;
    onClick: () => void;
  };
  children?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  icon: Icon,
  title,
  description,
  action,
  children,
}) => {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-2xs px-5 py-4 space-y-3 shrink-0">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Left: Icon + Title + Description */}
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <Icon className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-800 tracking-tight leading-snug">
              {title}
            </h1>
            <p className="text-xs text-slate-500 font-normal">
              {description}
            </p>
          </div>
        </div>

        {/* Right: Quick stat pills + Primary Action Button */}
        <div className="flex flex-wrap items-center gap-2.5 sm:self-center">
          {/* Stat pills (Active Pipeline / History / Total) are hidden on all pages */}

          {action && (
            <button
              onClick={action.onClick}
              type="button"
              className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm rounded-lg px-4 py-2 shadow-sm transition-all cursor-pointer shrink-0"
            >
              {action.icon && <action.icon className="w-4 h-4" />}
              <span>{action.label}</span>
            </button>
          )}

          {children}
        </div>
      </div>
    </div>
  );
};
