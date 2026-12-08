import React from 'react';
import { cn } from '@/lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'outline';
  size?: 'sm' | 'md';
}

export const Badge: React.FC<BadgeProps> = ({
  className,
  variant = 'default',
  size = 'md',
  ...props
}) => {
  const variants = {
    default: 'bg-elevated text-muted border border-border',
    primary: 'bg-accent/15 text-accent border border-accent/30',
    success: 'bg-ok/15 text-ok border border-ok/30',
    warning: 'bg-warn/15 text-warn border border-warn/30',
    danger: 'bg-danger/15 text-danger border border-danger/30',
    outline: 'bg-transparent border border-border text-text',
  };

  const sizes = {
    sm: 'px-2 py-0.5 text-[11px]',
    md: 'px-2.5 py-0.5 text-xs',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full font-medium tracking-wide',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    />
  );
};
