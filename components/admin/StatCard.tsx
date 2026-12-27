'use client';

import React, { useEffect, useState } from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';

export function StatCard({
  label,
  value,
  prefix = '',
  change,
  icon,
}: {
  label: string;
  value: number;
  prefix?: string;
  change: number;
  icon: React.ReactNode;
}) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const duration = 700;
    const start = performance.now();
    let frame = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(value * eased));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  const positive = change >= 0;

  return (
    <div className="card-surface rounded-lg p-6">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-[0.08em] text-ink-secondary">
          {label}
        </span>
        <span className="flex h-8 w-8 items-center justify-center rounded-md bg-bg-admin text-ink-primary">
          {icon}
        </span>
      </div>
      <p className="mt-4 font-serif text-3xl tabular-nums text-ink-primary">
        {prefix}
        {display.toLocaleString('en-IN')}
      </p>
      <div className="mt-2 flex items-center gap-1.5 text-xs">
        {positive ? (
          <TrendingUp className="h-3.5 w-3.5 text-success" />
        ) : (
          <TrendingDown className="h-3.5 w-3.5 text-sale" />
        )}
        <span className={positive ? 'font-medium text-success' : 'font-medium text-sale'}>
          {positive ? '+' : ''}
          {change}%
        </span>
        <span className="text-ink-secondary">vs last period</span>
      </div>
    </div>
  );
}
