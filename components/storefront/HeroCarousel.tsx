
'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import type { HeroSlide } from '@/types';

export function HeroCarousel({ slides }: { slides: HeroSlide[] }) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (slides.length <= 1) return;

    const timer = setInterval(() => {
      setIndex((i) => (i + 1) % slides.length);
    }, 6500);

    return () => clearInterval(timer);
  }, [slides.length]);

  const active = slides[index] || slides[0];

  if (!active) return null;

  const words = active.heading.split(' ');

  return (
    <section className="relative h-[82vh] min-h-[560px] max-h-[860px] w-full overflow-hidden bg-[#111111]">
      <AnimatePresence mode="wait">
        <motion.div
          key={active.id}
          initial={{ opacity: 0, scale: 1.06 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1, ease: [0.25, 0.1, 0.25, 1] }}
          className="absolute inset-0"
        >
          <Image
            src={active.image_url}
            alt={active.heading}
            fill
            priority
            sizes="100vw"
            className="object-cover"
          />

          <div className="absolute inset-0 bg-black/25" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/45 to-black/10" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#111111]/65 via-transparent to-black/20" />
        </motion.div>
      </AnimatePresence>

      <div className="relative z-10 mx-auto flex h-full max-w-container flex-col justify-end px-6 pb-20 lg:px-16 lg:pb-24">
        <div className="max-w-3xl">
          <motion.div
            initial={{ opacity: 0, x: -15 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7 }}
            className="mb-6 flex items-center gap-4"
          >
            <span className="h-px w-10 bg-[#C6AD87]" />
            <p className="text-[11px] font-medium uppercase tracking-[0.28em] text-[#D6C09D]">
              Season 2026 Collection
            </p>
          </motion.div>

          <AnimatePresence mode="wait">
            <motion.div key={active.id}>
              <h1 className="font-serif text-[44px] font-normal leading-[1.08] tracking-tight text-[#F5F1E9] sm:text-[60px] lg:text-[78px]">
                {words.map((word, i) => (
                  <motion.span
                    key={`${active.id}-${i}`}
                    initial={{ opacity: 0, y: 25 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.55,
                      delay: 0.12 + i * 0.08,
                    }}
                    className="mr-3 inline-block"
                  >
                    {word}
                  </motion.span>
                ))}
              </h1>

              {active.subheading && (
                <motion.p
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: 0.4 }}
                  className="mt-7 max-w-xl text-sm leading-8 text-white/75 sm:text-base"
                >
                  {active.subheading}
                </motion.p>
              )}

              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.55 }}
                className="mt-9"
              >
                <Link
                  href={active.cta_link || '/products'}
                  className="group inline-flex items-center gap-5 border border-[#C6AD87] bg-[#C6AD87] px-8 py-4 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#111111] transition-all duration-300 hover:border-[#E5D2B1] hover:bg-[#E5D2B1]"
                >
                  {active.cta_text || 'Shop Collection'}
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
              </motion.div>
            </motion.div>
          </AnimatePresence>
        </div>

        {slides.length > 1 && (
          <div className="mt-14 flex items-center gap-3">
            {slides.map((slide, i) => (
              <button
                key={slide.id}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Go to slide ${i + 1}`}
                className="group relative h-[2px] w-14 cursor-pointer overflow-hidden bg-white/30"
              >
                {i === index && (
                  <motion.div
                    key={`progress-${active.id}`}
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: 6.5, ease: 'linear' }}
                    style={{ transformOrigin: 'left' }}
                    className="h-full w-full bg-[#C6AD87]"
                  />
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
