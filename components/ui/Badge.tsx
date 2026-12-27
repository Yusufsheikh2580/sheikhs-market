import React from 'react';
import { cn } from '@/lib/utils';

type BadgeTone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger';

const toneClasses: Record<BadgeTone, string> = {
  neutral: 'bg-bg-secondary text-ink-primary border-subtle',
  accent: 'bg-blue-50 text-accent border-blue-200',
  success: 'bg-green-50 text-success border-green-200',
  warning: 'bg-amber-50 text-amber-700 border-amber-200',
  danger: 'bg-red-50 text-sale border-red-200',
};

export function Badge({
  children,
  tone = 'neutral',
  className,
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium uppercase tracking-[0.08em]',
        toneClasses[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export function getOrderStatusTone(status: string): BadgeTone {
  switch (status) {
    case 'delivered':
    case 'paid':
    case 'active':
      return 'success';
    case 'shipped':
    case 'processing':
      return 'accent';
    case 'pending':
    case 'draft':
      return 'warning';
    case 'cancelled':
    case 'failed':
    case 'refunded':
      return 'danger';
    default:
      return 'neutral';
  }
}
