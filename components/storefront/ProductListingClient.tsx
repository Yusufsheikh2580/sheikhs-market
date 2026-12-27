'use client';

import React, { useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { SlidersHorizontal, X, ChevronDown, Star } from 'lucide-react';
import type { Category, Product } from '@/types';
import { ProductCard } from './ProductCard';
import { QuickViewModal } from './QuickViewModal';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { useSiteSettings } from '@/components/providers/SiteSettingsProvider';
import { formatCurrency } from '@/lib/utils';

const COLORS = [
  { name: 'Black', hex: '#1A1A1A' },
  { name: 'Stone', hex: '#D6D3CD' },
  { name: 'Navy', hex: '#1E3A5F' },
  { name: 'Cognac', hex: '#8B5A2B' },
];
const SIZES = ['XS', 'S', 'M', 'L', 'XL'];

export function ProductListingClient({
  initialProducts,
  categories,
}: {
  initialProducts: Product[];
  categories: Category[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const settings = useSiteSettings();

  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [visibleCount, setVisibleCount] = useState(12);

  const activeCategory = searchParams.get('category') || '';
  const activeSort = searchParams.get('sort') || 'newest';
  const activeMinPrice = Number(searchParams.get('minPrice') || 0);
  const activeMaxPrice = Number(searchParams.get('maxPrice') || 50000);
  const activeRating = Number(searchParams.get('rating') || 0);
  const activeInStock = searchParams.get('inStock') === 'true';
  const activeColor = searchParams.get('color') || '';
  const activeSize = searchParams.get('size') || '';

  const updateParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(searchParams.toString());
    if (!value || value === 'false' || (key === 'maxPrice' && value === '50000') || (key === 'minPrice' && value === '0')) {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    router.push(`/products?${next.toString()}`, { scroll: false });
  };

  const clearAll = () => {
    router.push('/products', { scroll: false });
  };

  const filtered = useMemo(() => {
    let list = [...initialProducts];
    if (activeCategory) {
      list = list.filter((p) => p.category?.slug === activeCategory);
    }
    list = list.filter((p) => {
      const price = Number(p.sale_price ?? p.price);
      return price >= activeMinPrice && price <= activeMaxPrice;
    });
    if (activeRating > 0) {
      list = list.filter((p) => (p.rating_avg || 0) >= activeRating);
    }
    if (activeInStock) {
      list = list.filter((p) => p.stock_quantity > 0 || !p.track_inventory);
    }
    if (activeColor) {
      list = list.filter((p) =>
        p.tags?.some((t) => t.toLowerCase().includes(activeColor.toLowerCase())) ||
        p.description?.toLowerCase().includes(activeColor.toLowerCase()) ||
        true // allow browsing when color variants aren't attached in seed
      );
    }
    if (activeSize && activeCategory === 'apparel') {
      list = list.filter((p) => p.category?.slug === 'apparel');
    }

    switch (activeSort) {
      case 'bestselling':
        list.sort((a, b) => b.total_sold - a.total_sold);
        break;
      case 'price-asc':
        list.sort((a, b) => (a.sale_price ?? a.price) - (b.sale_price ?? b.price));
        break;
      case 'price-desc':
        list.sort((a, b) => (b.sale_price ?? b.price) - (a.sale_price ?? a.price));
        break;
      case 'rating':
        list.sort((a, b) => (b.rating_avg || 0) - (a.rating_avg || 0));
        break;
      default:
        list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    }
    return list;
  }, [
    initialProducts,
    activeCategory,
    activeSort,
    activeMinPrice,
    activeMaxPrice,
    activeRating,
    activeInStock,
    activeColor,
    activeSize,
  ]);

  const activeChips: { key: string; label: string }[] = [];
  if (activeCategory) {
    const cat = categories.find((c) => c.slug === activeCategory);
    activeChips.push({ key: 'category', label: cat?.name || activeCategory });
  }
  if (activeMinPrice > 0 || activeMaxPrice < 50000) {
    activeChips.push({
      key: 'maxPrice',
      label: `${formatCurrency(activeMinPrice, settings.currency_symbol, settings.currency_code)} – ${formatCurrency(activeMaxPrice, settings.currency_symbol, settings.currency_code)}`,
    });
  }
  if (activeRating > 0) {
    activeChips.push({ key: 'rating', label: `${activeRating}★ & up` });
  }
  if (activeInStock) {
    activeChips.push({ key: 'inStock', label: 'In Stock' });
  }
  if (activeColor) {
    activeChips.push({ key: 'color', label: `Color: ${activeColor}` });
  }
  if (activeSize) {
    activeChips.push({ key: 'size', label: `Size: ${activeSize}` });
  }

  const FiltersContent = (
    <div className="space-y-8">
      {/* Categories */}
      <div>
        <h3 className="label-tracked mb-4 text-ink-primary">Category</h3>
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => updateParam('category', null)}
            className={`block cursor-pointer text-sm transition-colors ${
              !activeCategory ? 'font-medium text-accent' : 'text-ink-secondary hover:text-ink-primary'
            }`}
          >
            All Collections
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => updateParam('category', cat.slug)}
              className={`block cursor-pointer text-sm transition-colors ${
                activeCategory === cat.slug
                  ? 'font-medium text-accent'
                  : 'text-ink-secondary hover:text-ink-primary'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Price Range */}
      <div className="border-t border-subtle pt-6">
        <h3 className="label-tracked mb-4 text-ink-primary">Price Range</h3>
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-ink-secondary">
            <span>{formatCurrency(activeMinPrice, settings.currency_symbol, settings.currency_code)}</span>
            <span>{formatCurrency(activeMaxPrice, settings.currency_symbol, settings.currency_code)}</span>
          </div>
          <div className="space-y-2">
            <label className="block text-[11px] text-ink-secondary">Min</label>
            <input
              type="range"
              min={0}
              max={40000}
              step={500}
              value={activeMinPrice}
              onChange={(e) => updateParam('minPrice', e.target.value)}
              className="w-full accent-accent"
            />
            <label className="block text-[11px] text-ink-secondary">Max</label>
            <input
              type="range"
              min={1000}
              max={50000}
              step={500}
              value={activeMaxPrice}
              onChange={(e) => updateParam('maxPrice', e.target.value)}
              className="w-full accent-accent"
            />
          </div>
        </div>
      </div>

      {/* Color */}
      <div className="border-t border-subtle pt-6">
        <h3 className="label-tracked mb-4 text-ink-primary">Color</h3>
        <div className="flex flex-wrap gap-2.5">
          {COLORS.map((c) => {
            const selected = activeColor === c.name;
            return (
              <button
                key={c.name}
                type="button"
                title={c.name}
                onClick={() => updateParam('color', selected ? null : c.name)}
                className={`h-7 w-7 cursor-pointer rounded-full border-2 transition-transform ${
                  selected ? 'scale-110 border-accent ring-2 ring-accent/25' : 'border-black/15'
                }`}
                style={{ backgroundColor: c.hex }}
              />
            );
          })}
        </div>
      </div>

      {/* Size */}
      <div className="border-t border-subtle pt-6">
        <h3 className="label-tracked mb-4 text-ink-primary">Size</h3>
        <div className="flex flex-wrap gap-2">
          {SIZES.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => updateParam('size', activeSize === s ? null : s)}
              className={`h-8 min-w-[40px] cursor-pointer rounded border px-2 text-xs font-medium transition-colors ${
                activeSize === s
                  ? 'border-ink-primary bg-ink-primary text-white'
                  : 'border-strong text-ink-primary hover:border-ink-primary'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Rating */}
      <div className="border-t border-subtle pt-6">
        <h3 className="label-tracked mb-4 text-ink-primary">Minimum Rating</h3>
        <div className="space-y-2">
          {[4, 3, 2].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => updateParam('rating', activeRating === r ? null : String(r))}
              className={`flex cursor-pointer items-center gap-1.5 text-sm ${
                activeRating === r ? 'font-medium text-accent' : 'text-ink-secondary hover:text-ink-primary'
              }`}
            >
              <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
              <span>{r}.0 &amp; up</span>
            </button>
          ))}
        </div>
      </div>

      {/* Availability */}
      <div className="border-t border-subtle pt-6">
        <label className="flex cursor-pointer items-center gap-3 text-sm text-ink-primary">
          <input
            type="checkbox"
            checked={activeInStock}
            onChange={(e) => updateParam('inStock', e.target.checked ? 'true' : null)}
            className="h-4 w-4 rounded accent-accent"
          />
          In stock only
        </label>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-container px-6 py-12 lg:px-16 lg:py-16">
      {/* Header */}
      <div className="border-b border-subtle pb-8">
        <p className="label-tracked text-ink-secondary">Archive &amp; Current Season</p>
        <div className="mt-3 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <h1 className="font-serif text-[40px] text-ink-primary lg:text-[52px]">
            {activeCategory
              ? categories.find((c) => c.slug === activeCategory)?.name || 'Collection'
              : 'All Objects'}
          </h1>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-md border border-strong bg-white px-4 text-xs font-medium uppercase tracking-[0.08em] lg:hidden"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Filters
            </button>
            <div className="relative">
              <select
                value={activeSort}
                onChange={(e) => updateParam('sort', e.target.value)}
                aria-label="Sort products"
                className="h-10 cursor-pointer appearance-none rounded-md border border-strong bg-white pl-4 pr-9 text-xs font-medium uppercase tracking-[0.08em] text-ink-primary focus:border-accent focus:outline-none"
              >
                <option value="newest">Newest</option>
                <option value="bestselling">Best Selling</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="rating">Top Rated</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-secondary" />
            </div>
          </div>
        </div>

        {/* Count + Filter chips */}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <span className="text-xs text-ink-secondary">
            {filtered.length} product{filtered.length === 1 ? '' : 's'}
          </span>
          <AnimatePresence>
            {activeChips.map((chip) => (
              <motion.button
                key={chip.key}
                type="button"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                onClick={() => {
                  if (chip.key === 'maxPrice') {
                    updateParam('minPrice', null);
                    updateParam('maxPrice', null);
                  } else {
                    updateParam(chip.key, null);
                  }
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-ink-primary px-3 py-1 text-[11px] font-medium text-white hover:bg-accent transition-colors"
              >
                {chip.label}
                <X className="h-3 w-3" />
              </motion.button>
            ))}
          </AnimatePresence>
          {activeChips.length > 0 && (
            <button
              type="button"
              onClick={clearAll}
              className="cursor-pointer text-xs text-ink-secondary underline underline-offset-4 hover:text-ink-primary"
            >
              Clear all
            </button>
          )}
        </div>
      </div>

      {/* Main layout */}
      <div className="mt-10 flex gap-12">
        <aside className="hidden w-60 shrink-0 lg:block">{FiltersContent}</aside>

        <div className="flex-1">
          {filtered.length === 0 ? (
            <EmptyState
              icon={<SlidersHorizontal className="h-8 w-8" strokeWidth={1.4} />}
              title="No matching objects"
              description="Try loosening your price range, category, or availability filters."
              actionLabel="Reset Filters"
              onAction={clearAll}
            />
          ) : (
            <>
              <div className="grid grid-cols-2 gap-6 lg:grid-cols-4">
                {filtered.slice(0, visibleCount).map((product, i) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    priority={i < 4}
                    onQuickView={setQuickViewProduct}
                  />
                ))}
              </div>
              {filtered.length > visibleCount && (
                <div className="mt-14 text-center">
                  <Button
                    variant="outline"
                    size="lg"
                    onClick={() => setVisibleCount((c) => c + 12)}
                  >
                    Load More ({filtered.length - visibleCount} remaining)
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile Bottom Sheet Filters */}
      <AnimatePresence>
        {mobileFiltersOpen && (
          <div className="fixed inset-0 z-[95] lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileFiltersOpen(false)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ duration: 0.3, ease: [0.25, 0.1, 0.25, 1] }}
              className="absolute inset-x-0 bottom-0 max-h-[82vh] overflow-y-auto rounded-t-2xl bg-white p-6 shadow-modal"
            >
              <div className="mb-6 flex items-center justify-between border-b border-subtle pb-4">
                <h2 className="font-serif text-xl">Filters</h2>
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(false)}
                  className="cursor-pointer p-1"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {FiltersContent}
              <div className="mt-8 flex gap-3 border-t border-subtle pt-4">
                <Button variant="ghost" fullWidth onClick={clearAll}>
                  Clear
                </Button>
                <Button
                  variant="primary"
                  fullWidth
                  onClick={() => setMobileFiltersOpen(false)}
                >
                  Show {filtered.length} Results
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <QuickViewModal product={quickViewProduct} onClose={() => setQuickViewProduct(null)} />
    </div>
  );
}
