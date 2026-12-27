'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight } from 'lucide-react';
import type { PromoBanner } from '@/types';
import { Button } from '@/components/ui/Button';

export function PromoBannerSection({ banner }: { banner: PromoBanner | null }) {
  const [timeLeft, setTimeLeft] = useState({ d: 0, h: 0, m: 0, s: 0 });
  const [hasCountdown, setHasCountdown] = useState(false);

  useEffect(() => {
    if (!banner?.end_date) return;
    const end = new Date(banner.end_date).getTime();

    const tick = () => {
      const diff = end - Date.now();
      if (diff <= 0) {
        setHasCountdown(false);
        return;
      }
      setHasCountdown(true);
      setTimeLeft({
        d: Math.floor(diff / 86400000),
        h: Math.floor((diff % 86400000) / 3600000),
        m: Math.floor((diff % 3600000) / 60000),
        s: Math.floor((diff % 60000) / 1000),
      });
    };

    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [banner?.end_date]);

  if (!banner || !banner.is_active) return null;

  return (
    <section
      style={{ backgroundColor: banner.background_color || '#1A1A1A' }}
      className="relative overflow-hidden py-24 text-white lg:py-32"
    >
      {banner.image_url && (
        <Image
          src={banner.image_url}
          alt={banner.title}
          fill
          sizes="100vw"
          className="object-cover opacity-30"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/50 to-transparent" />

      <div className="relative z-10 mx-auto flex max-w-container flex-col items-start justify-between gap-12 px-6 lg:flex-row lg:items-center lg:px-16">
        <div className="max-w-xl">
          <p className="label-tracked text-white/70">Limited Release</p>
          <h2 className="mt-4 font-serif text-[36px] leading-[1.2] lg:text-[44px]">
            {banner.title}
          </h2>
          {banner.subtitle && (
            <p className="mt-4 text-base text-white/80 leading-relaxed">{banner.subtitle}</p>
          )}
          <Link href={banner.cta_link || '/products'} className="mt-8 inline-block">
            <Button variant="accent" size="lg">
              {banner.cta_text || 'Shop Now'}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>

        {hasCountdown && (
          <div className="grid grid-cols-4 gap-4 sm:gap-6">
            {[
              { label: 'Days', val: timeLeft.d },
              { label: 'Hours', val: timeLeft.h },
              { label: 'Min', val: timeLeft.m },
              { label: 'Sec', val: timeLeft.s },
            ].map((unit) => (
              <div
                key={unit.label}
                className="flex min-w-[68px] flex-col items-center rounded-md border border-white/15 bg-white/10 px-4 py-4 backdrop-blur-sm"
              >
                <span className="font-serif text-3xl tabular-nums text-white sm:text-4xl">
                  {String(unit.val).padStart(2, '0')}
                </span>
                <span className="mt-1 text-[10px] uppercase tracking-[0.12em] text-white/70">
                  {unit.label}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
