
'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { Search, X, ArrowRight, Clock } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';
import { useSiteSettings } from '@/components/providers/SiteSettingsProvider';
import type { Product } from '@/types';

const RECENT_KEY = "sheikhs_market_recent_searches";

export function SearchModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const settings = useSiteSettings();
  const inputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [recent, setRecent] = useState<string[]>([]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(RECENT_KEY);
      if (saved) setRecent(JSON.parse(saved));
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
      setTimeout(() => inputRef.current?.focus(), 60);
    } else {
      document.body.style.overflow = '';
    }

    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);

      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query.trim())}`);
        const data = await res.json();

        setResults(data.products || []);
        setActiveIndex(-1);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 240);

    return () => clearTimeout(timer);
  }, [query]);

  const saveRecent = (term: string) => {
    const clean = term.trim();
    if (!clean) return;

    const next = [clean, ...recent.filter((r) => r !== clean)].slice(0, 5);

    setRecent(next);

    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, -1));
    } else if (e.key === 'Enter') {
      e.preventDefault();

      if (activeIndex >= 0 && results[activeIndex]) {
        saveRecent(query);
        onClose();
        router.push(`/products/${results[activeIndex].slug}`);
      } else if (query.trim()) {
        saveRecent(query);
        onClose();
        router.push(`/search?q=${encodeURIComponent(query.trim())}`);
      }
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[100]">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
          />

          <motion.div
            initial={{ y: -24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -24, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.25, 0.1, 0.25, 1] }}
            className="relative z-10 w-full bg-white shadow-modal border-b border-subtle"
          >
            <div className="mx-auto max-w-container px-6 py-8 lg:px-16">
              <div className="flex items-center gap-4 border-b border-ink-primary pb-4">
                <Search className="h-6 w-6 text-ink-secondary" strokeWidth={1.5} />

                <input
                  ref={inputRef}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Search objects, materials, collections..."
                  className="w-full bg-transparent font-serif text-2xl text-ink-primary placeholder:text-ink-secondary/50 focus:outline-none sm:text-3xl"
                />

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close search"
                  className="cursor-pointer p-2 text-ink-secondary hover:text-ink-primary"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>

              {!query.trim() && recent.length > 0 && (
                <div className="mt-6">
                  <p className="label-tracked text-ink-secondary">Recent Searches</p>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {recent.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => setQuery(term)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-subtle bg-bg-secondary px-3.5 py-1.5 text-xs text-ink-primary hover:border-ink-primary transition-colors"
                      >
                        <Clock className="h-3 w-3 text-ink-secondary" />
                        {term}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {loading && (
                <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
                  {[0, 1, 2, 3].map((i) => (
                    <div key={i} className="skeleton-shimmer h-40 rounded-md" />
                  ))}
                </div>
              )}

              {!loading && query.trim() && results.length === 0 && (
                <p className="mt-8 text-sm text-ink-secondary">
                  No results found for &ldquo;{query}&rdquo;. Try another keyword.
                </p>
              )}

              {!loading && results.length > 0 && (
                <div className="mt-8">
                  <div className="mb-4 flex items-center justify-between">
                    <p className="label-tracked text-ink-secondary">
                      {results.length} Result{results.length === 1 ? '' : 's'}
                    </p>

                    <Link
                      href={`/search?q=${encodeURIComponent(query.trim())}`}
                      onClick={() => {
                        saveRecent(query);
                        onClose();
                      }}
                      className="inline-flex items-center gap-1 text-xs uppercase tracking-[0.08em] text-accent hover:underline"
                    >
                      View all results
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {results.slice(0, 8).map((product, idx) => {
                      const img =
                        product.images?.[0]?.image_url ||
                        'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=600&q=80';

                      return (
                        <Link
                          key={product.id}
                          href={`/products/${product.slug}`}
                          onClick={() => {
                            saveRecent(query);
                            onClose();
                          }}
                          className={`flex items-center gap-4 rounded-md border p-3 transition-colors ${
                            idx === activeIndex
                              ? 'border-accent bg-accent-soft/50'
                              : 'border-subtle hover:border-strong'
                          }`}
                        >
                          <div className="relative h-16 w-14 shrink-0 overflow-hidden bg-bg-secondary">
                            <Image
                              src={img}
                              alt={product.title}
                              fill
                              sizes="56px"
                              className="object-cover"
                            />
                          </div>

                          <div className="min-w-0">
                            <p className="truncate font-serif text-sm text-ink-primary">
                              {product.title}
                            </p>

                            <p className="mt-0.5 text-xs text-ink-secondary">
                              {formatCurrency(
                                product.sale_price ?? product.price,
                                settings.currency_symbol,
                                settings.currency_code
                              )}
                            </p>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
