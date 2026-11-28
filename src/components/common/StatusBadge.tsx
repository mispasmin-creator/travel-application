import React from 'react';
import { WorkflowStage } from '../../types';

interface StatusBadgeProps {
  status?: string;
  stage?: WorkflowStage;
  isCancelled?: boolean;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

const themeClasses = {
  emerald: {
    container: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dot: 'bg-emerald-500',
  },
  amber: {
    container: 'bg-amber-50 text-amber-700 border-amber-200',
    dot: 'bg-amber-500',
  },
  rose: {
    container: 'bg-rose-50 text-rose-700 border-rose-200',
    dot: 'bg-rose-500',
  },
  indigo: {
    container: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    dot: 'bg-indigo-500',
  },
  slate: {
    container: 'bg-slate-100 text-slate-700 border-slate-200',
    dot: 'bg-slate-400',
  },
};

const sizeClasses = {
  sm: 'px-2 py-0.5 text-[11px]',
  md: 'px-2.5 py-0.5 text-xs',
  lg: 'px-3 py-1 text-sm',
};

function BadgePill({
  theme,
  label,
  size = 'md',
  className = '',
}: {
  theme: keyof typeof themeClasses;
  label: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const conf = themeClasses[theme];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-semibold border ${conf.container} ${sizeClasses[size]} ${className} shrink-0`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${conf.dot}`} />
      <span className="truncate">{label}</span>
    </span>
  );
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  stage,
  isCancelled,
  className = '',
  size = 'md',
}) => {
  if (isCancelled || (status && status.toLowerCase().includes('cancel'))) {
    return <BadgePill theme="rose" label="Cancelled" size={size} className={className} />;
  }

  if (stage) {
    switch (stage) {
      case 'Completed':
        return <BadgePill theme="emerald" label="Completed" size={size} className={className} />;
      case 'Pending Stage 1 (Indent)':
        return <BadgePill theme="indigo" label="Stage 1: Indent" size={size} className={className} />;
      case 'Pending Stage 2 (Booking)':
        return <BadgePill theme="amber" label="Stage 2: Booking" size={size} className={className} />;
      case 'Pending Stage 3 (Travel/Cancel)':
        return <BadgePill theme="indigo" label="Stage 3: Travel" size={size} className={className} />;
      case 'Pending Stage 4 (Payment)':
        return <BadgePill theme="amber" label="Stage 4: Payment" size={size} className={className} />;
      case 'Pending Stage 5 (Tally)':
        return <BadgePill theme="slate" label="Stage 5: Tally" size={size} className={className} />;
      default:
        break;
    }
  }

  // Fallback for general status strings
  const stLower = (status || '').toLowerCase();
  if (
    stLower.includes('confirm') ||
    stLower.includes('received') ||
    stLower.includes('paid') ||
    stLower.includes('travelled') ||
    stLower.includes('success')
  ) {
    return <BadgePill theme="emerald" label={status || 'Completed'} size={size} className={className} />;
  }

  if (stLower.includes('pending') || stLower.includes('partial') || stLower.includes('due') || stLower.includes('progress')) {
    return <BadgePill theme="amber" label={status || 'Pending'} size={size} className={className} />;
  }

  return <BadgePill theme="slate" label={status || 'Active'} size={size} className={className} />;
};
