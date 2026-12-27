'use client';

import React from 'react';
import { Truck, ShieldCheck, RefreshCw, Award, Sparkles, Lock } from 'lucide-react';

const ITEMS = [
  { icon: Truck, label: 'Complimentary Shipping Over ₹5,000' },
  { icon: ShieldCheck, label: '2-Year Craftsmanship Guarantee' },
  { icon: RefreshCw, label: '30-Day Effortless Returns' },
  { icon: Award, label: 'Responsibly Sourced Materials' },
  { icon: Lock, label: 'Secured by Razorpay' },
  { icon: Sparkles, label: 'Plastic-Free Archival Packaging' },
];

export function TrustMarquee() {
  const repeated = [...ITEMS, ...ITEMS];
  return (
    <div className="overflow-hidden border-y border-subtle bg-white py-5">
      <div className="flex w-max animate-marquee items-center gap-12 whitespace-nowrap">
        {repeated.map((item, i) => {
          const Icon = item.icon;
          return (
            <div
              key={`${item.label}-${i}`}
              className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.12em] text-ink-secondary"
            >
              <Icon className="h-4 w-4 text-ink-primary" strokeWidth={1.5} />
              <span>{item.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
