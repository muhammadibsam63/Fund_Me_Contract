import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react';
import type { ReactNode } from 'react';

type Tone = 'info' | 'success' | 'warning' | 'error';

const TONES: Record<Tone, { wrapper: string; icon: string; Icon: typeof Info }> = {
  info: { wrapper: 'border-primary/25 bg-primary-soft/70 text-text', icon: 'text-primary', Icon: Info },
  success: { wrapper: 'border-success/25 bg-success-soft text-text', icon: 'text-success', Icon: CheckCircle2 },
  warning: { wrapper: 'border-warning/30 bg-warning-soft text-text', icon: 'text-warning', Icon: AlertTriangle },
  error: { wrapper: 'border-danger/25 bg-danger-soft text-text', icon: 'text-danger', Icon: XCircle },
};

interface AlertProps {
  tone?: Tone;
  title?: string;
  children: ReactNode;
  action?: ReactNode;
  className?: string;
}

export function Alert({ tone = 'info', title, children, action, className = '' }: AlertProps) {
  const { wrapper, icon, Icon } = TONES[tone];

  return (
    <div className={`flex items-start gap-3 rounded-xl border p-4 text-sm ${wrapper} ${className}`} role={tone === 'error' ? 'alert' : 'status'}>
      <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${icon}`} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold">{title}</p>}
        <div className={title ? 'mt-0.5 text-sm text-muted' : 'text-sm'}>{children}</div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
