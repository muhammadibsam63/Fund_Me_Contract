import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

interface StatCardProps {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: LucideIcon;
  loading?: boolean;
  accent?: boolean;
}

export function StatCard({ label, value, hint, icon: Icon, loading = false, accent = false }: StatCardProps) {
  return (
    <div className={`card p-5 ${accent ? 'border-primary/25 bg-primary-soft/60' : ''}`}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] font-medium text-muted">{label}</p>
        {Icon && (
          <span
            className={`flex h-8 w-8 items-center justify-center rounded-lg ${
              accent ? 'bg-primary/15 text-primary' : 'bg-subtle text-muted'
            }`}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
          </span>
        )}
      </div>
      <div className="mt-2.5">
        {loading ? (
          <div className="skeleton h-8 w-28" />
        ) : (
          <p className="stat-value">{value}</p>
        )}
      </div>
      {hint && <div className="mt-1.5 text-xs text-muted">{hint}</div>}
    </div>
  );
}
