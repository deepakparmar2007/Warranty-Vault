import { CircleAlert, Clock3, ShieldCheck } from 'lucide-react';

const statusStyles = {
  Active: {
    icon: ShieldCheck,
    classes: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-400/20',
  },
  'Expiring Soon': {
    icon: Clock3,
    classes: 'bg-amber-50 text-amber-800 ring-amber-600/20 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-400/20',
  },
  Expired: {
    icon: CircleAlert,
    classes: 'bg-rose-50 text-rose-700 ring-rose-600/20 dark:bg-rose-950/60 dark:text-rose-300 dark:ring-rose-400/20',
  },
};

function StatusBadge({ status, daysRemaining, className = '' }) {
  const config = statusStyles[status] || {
    icon: CircleAlert,
    classes: 'bg-slate-100 text-slate-700 ring-slate-500/20 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-400/20',
  };
  const StatusIcon = config.icon;
  const hasDaysRemaining = Number.isFinite(daysRemaining) && daysRemaining >= 0;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${config.classes} ${className}`}
    >
      <StatusIcon aria-hidden="true" className="size-3.5" />
      <span>{status}</span>
      {hasDaysRemaining && (
        <span className="font-normal opacity-80">
          · {daysRemaining} {daysRemaining === 1 ? 'day' : 'days'} left
        </span>
      )}
    </span>
  );
}

export default StatusBadge;
