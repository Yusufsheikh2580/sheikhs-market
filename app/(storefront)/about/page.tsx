
import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import type { Metadata } from 'next';
import { Button } from '@/components/ui/Button';

export const metadata: Metadata = {
  title: 'About Us',
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-container px-6 py-16 lg:px-16 lg:py-24">
      <div className="max-w-3xl">
        <p className="label-tracked text-ink-secondary">Our Philosophy</p>

        <h1 className="mt-4 font-serif text-[44px] leading-[1.15] text-ink-primary lg:text-[60px]">
          Fewer things, shaped with patience.
        </h1>

        <p className="mt-6 text-base leading-[1.7] text-ink-secondary">
          Founded in Mumbai, Sheikh&apos;s Market is an independent design house
          dedicated to quiet, tactile essentials across apparel, leather goods,
          home objects, and botanical care. Every release begins with raw
          material provenance — working closely with family-owned mills,
          tanneries, and kilns that share our belief in longevity over
          seasonality.
        </p>
      </div>

      <div className="relative mt-16 aspect-[16/8] w-full overflow-hidden bg-bg-secondary border border-subtle">
        <Image
          src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1800&q=85"
          alt="Sheikh's Market studio space"
          fill
          sizes="100vw"
          className="object-cover"
        />
      </div>

      <div className="mt-20 grid grid-cols-1 gap-12 md:grid-cols-3">
        {[
          {
            title: 'Honest Materials',
            body: 'RWS-certified Australian merino, vegetable-tanned Tuscan calfskin, lead-free mineral glazes, and cold-pressed botanicals.',
          },
          {
            title: 'Small-Batch Production',
            body: 'We produce measured quantities to eliminate deadstock and maintain close quality oversight across every stitch and pour.',
          },
          {
            title: 'Built to Repair',
            body: 'Every timepiece and leather carryall is backed by a two-year craftsmanship guarantee and lifetime studio refurbishment.',
          },
        ].map((pillar) => (
          <div key={pillar.title} className="border-t border-black/10 pt-6">
            <h2 className="font-serif text-2xl text-ink-primary">
              {pillar.title}
            </h2>

            <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
              {pillar.body}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-20 flex justify-center">
        <Link href="/products">
          <Button variant="primary" size="lg">
            Explore the Collection
          </Button>
        </Link>
      </div>
    </div>
  );
}
