import React from 'react';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export type ToastVariant = 'success' | 'error' | 'danger' | 'info' | 'warning';

export interface ToastProps {
  id: string;
  title?: string;
  message: string;
  variant?: ToastVariant;
  onClose: () => void;
}

export const Toast: React.FC<ToastProps> = ({ id, title, message, variant = 'info', onClose }) => {
  const styles = {
    success: 'border-ok/40 bg-surface text-text',
    error: 'border-danger/40 bg-surface text-text',
    danger: 'border-danger/40 bg-surface text-text',
    warning: 'border-warn/40 bg-surface text-text',
    info: 'border-accent/40 bg-surface text-text',
  };

  const icons = {
    success: <CheckCircle2 className="h-5 w-5 text-ok" />,
    error: <AlertCircle className="h-5 w-5 text-danger" />,
    danger: <AlertCircle className="h-5 w-5 text-danger" />,
    warning: <AlertTriangle className="h-5 w-5 text-warn" />,
    info: <Info className="h-5 w-5 text-accent" />,
  };

  return (
    <div
      id={id}
      className={cn(
        'pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-lg border p-4 shadow-lg',
        styles[variant]
      )}
      role="alert"
    >
      <div className="shrink-0">{icons[variant]}</div>
      <div className="flex-1 pt-0.5">
        {title && <p className="text-sm font-semibold">{title}</p>}
        <p className="text-sm text-muted">{message}</p>
      </div>
      <button
        type="button"
        onClick={onClose}
        className="shrink-0 rounded-md p-1 text-muted hover:bg-elevated hover:text-text"
        aria-label="Kapat"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
};
