
'use client';

import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check, Heart, Minus, Plus, ShoppingBag, Star, Truck,
  ShieldCheck, RefreshCw,
} from 'lucide-react';
import type { Product, Review } from '@/types';
import { formatCurrency, formatDate, getEffectivePrice } from '@/lib/utils';
import { sanitizeHtml } from '@/lib/security';
import { useCart } from '@/components/providers/CartProvider';
import { useWishlist } from '@/components/providers/WishlistProvider';
import { useSiteSettings } from '@/components/providers/SiteSettingsProvider';
import { useAuth } from '@/components/providers/AuthProvider';
import { useToast } from '@/components/providers/ToastProvider';
import { Button } from '@/components/ui/Button';
import { Accordion } from '@/components/ui/Accordion';
import { FloatingInput, FloatingTextarea } from '@/components/ui/Input';
import { ProductCard } from './ProductCard';

const DEFAULT_COLORS = [
  { name: 'Obsidian', hex: '#1A1A1A' },
  { name: 'Chalk', hex: '#E8E6E1' },
  { name: 'Slate', hex: '#4A5568' },
];

const DEFAULT_SIZES = ['XS', 'S', 'M', 'L', 'XL'];

export function ProductDetailClient({
  product,
  initialReviews,
  relatedProducts,
}: {
  product: Product;
  initialReviews: Review[];
  relatedProducts: Product[];
}) {
  const settings = useSiteSettings();
  const { addItem } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { user, profile } = useAuth();
  const { showToast } = useToast();

  const galleryImages =
    product.images && product.images.length > 0
      ? product.images
      : [
          {
            id: 'fallback',
            product_id: product.id,
            image_url:
              'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=1000&q=80',
            sort_order: 0,
            alt_text: product.title,
          },
        ];

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [pulseKey, setPulseKey] = useState(0);
  const [zoomOrigin, setZoomOrigin] = useState({
    x: 50,
    y: 50,
    active: false,
  });
  const [selectedColor, setSelectedColor] = useState(DEFAULT_COLORS[0].name);
  const [selectedSize, setSelectedSize] = useState('M');
  const [quantity, setQuantity] = useState(1);

  const [reviews, setReviews] = useState<Review[]>(initialReviews);
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState('');
  const [revBody, setRevBody] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const mainImageRef = useRef<HTMLDivElement>(null);

  const { current, original, onSale } = getEffectivePrice(product);
  const showSizes = product.category?.slug === 'apparel';
  const maxStock = product.track_inventory ? product.stock_quantity : 99;
  const outOfStock =
    product.track_inventory &&
    !product.allow_backorders &&
    maxStock <= 0;
  const wishlisted = isWishlisted(product.id);

  const ratingBreakdown = useMemo(() => {
    const counts = [5, 4, 3, 2, 1].map((star) => ({
      star,
      count: reviews.filter((r) => r.rating === star).length,
    }));

    const total = reviews.length || 1;

    return counts.map((c) => ({
      ...c,
      pct: Math.round((c.count / total) * 100),
    }));
  }, [reviews]);

  const handleAddToCart = () => {
    if (outOfStock) return;

    const variantPairs = [
      { option_name: 'Color', value: selectedColor },
      ...(showSizes
        ? [{ option_name: 'Size', value: selectedSize }]
        : []),
    ];

    addItem(
      {
        product_id: product.id,
        variant_id: null,
        slug: product.slug,
        title: product.title,
        image_url: galleryImages[0].image_url,
        price: current,
        quantity,
        max_stock: maxStock || 99,
        variant_label: variantPairs
          .map((v) => `${v.option_name}: ${v.value}`)
          .join(' / '),
        variant_info: variantPairs,
      },
      mainImageRef.current?.getBoundingClientRect() || null
    );
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!revBody.trim()) return;

    setSubmittingReview(true);

    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          product_id: product.id,
          rating: revRating,
          title: revTitle.trim(),
          body: revBody.trim(),
          author_name:
            profile?.full_name ||
            user?.email?.split('@')[0] ||
            'Client',
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        showToast(data.error || 'Could not submit review', 'error');
      } else {
        setReviews((prev) => [data.review, ...prev]);
        setRevTitle('');
        setRevBody('');
        setRevRating(5);
        showToast('Review published', 'success');
      }
    } catch {
      showToast('Could not submit review', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleThumbnailClick = (idx: number) => {
    setActiveImageIdx(idx);
    setPulseKey((k) => k + 1);
  };

  const specs = Object.entries(product.specifications || {});

  return (
    <main className="min-h-screen bg-[#111111] text-[#E9E5DE]">
      <div className="mx-auto max-w-container px-6 py-10 lg:px-16 lg:py-14">

        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="mb-8 flex flex-wrap items-center gap-2 text-xs text-[#AAA49A]"
        >
          <Link href="/" className="transition-colors hover:text-[#C6AD87]">
            Home
          </Link>
          <span>/</span>
          <Link href="/products" className="transition-colors hover:text-[#C6AD87]">
            Shop
          </Link>

          {product.category && (
            <>
              <span>/</span>
              <Link
                href={`/products?category=${product.category.slug}`}
                className="transition-colors hover:text-[#C6AD87]"
              >
                {product.category.name}
              </Link>
            </>
          )}

          <span>/</span>
          <span className="text-[#F5F1E9]">{product.title}</span>
        </nav>

        {/* Main Product */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">

          {/* Image Gallery */}
          <div className="lg:col-span-7">
            <div className="flex flex-col-reverse gap-4 sm:flex-row">

              <div className="no-scrollbar flex gap-3 overflow-x-auto sm:w-20 sm:flex-col">
                {galleryImages.map((img, idx) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => handleThumbnailClick(idx)}
                    className={`relative aspect-[3/4] w-16 shrink-0 cursor-pointer overflow-hidden border transition-all sm:w-20 ${
                      idx === activeImageIdx
                        ? 'border-[#C6AD87] opacity-100'
                        : 'border-[#39332B] opacity-60 hover:border-[#C6AD87] hover:opacity-100'
                    }`}
                  >
                    <Image
                      src={img.image_url}
                      alt={img.alt_text || product.title}
                      fill
                      sizes="80px"
                      className="object-cover"
                    />
                  </button>
                ))}
              </div>

              <div
                ref={mainImageRef}
                onMouseMove={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();

                  setZoomOrigin({
                    x: ((e.clientX - rect.left) / rect.width) * 100,
                    y: ((e.clientY - rect.top) / rect.height) * 100,
                    active: true,
                  });
                }}
                onMouseLeave={() =>
                  setZoomOrigin((z) => ({ ...z, active: false }))
                }
                className="relative aspect-[3/4] flex-1 cursor-zoom-in overflow-hidden border border-[#39332B] bg-[#202020]"
              >
                <AnimatePresence mode="wait">
                  <motion.div
                    key={`${activeImageIdx}-${pulseKey}`}
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    className="relative h-full w-full"
                  >
                    <Image
                      src={galleryImages[activeImageIdx].image_url}
                      alt={product.title}
                      fill
                      priority
                      sizes="(max-width: 1024px) 100vw, 55vw"
                      style={{
                        transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                        transform: zoomOrigin.active
                          ? 'scale(1.65)'
                          : 'scale(1)',
                        transition: 'transform 0.25s ease-out',
                      }}
                      className="object-cover"
                    />
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>

          {/* Product Information */}
          <div className="lg:col-span-5">
            <div className="sticky top-24">

              <p className="label-tracked text-[#C6AD87]">
                {product.category?.name || "Sheikh's Market Edition"}
              </p>

              <h1 className="mt-2 font-serif text-[34px] leading-[1.15] text-[#F5F1E9] lg:text-[42px]">
                {product.title}
              </h1>

              <div className="mt-3 flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-0.5 text-[#C6AD87]">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`h-4 w-4 ${
                        i < Math.round(product.rating_avg || 5)
                          ? 'fill-[#C6AD87]'
                          : 'text-[#514A40]'
                      }`}
                    />
                  ))}
                </div>

                <span className="text-xs text-[#AAA49A]">
                  {(product.rating_avg || 5).toFixed(1)} · {reviews.length} reviews
                </span>

                {product.sku && (
                  <span className="text-xs text-[#AAA49A]">
                    · SKU {product.sku}
                  </span>
                )}
              </div>

              {/* Price */}
              <div className="mt-6 flex items-baseline gap-3">
                <span
                  className={`text-2xl font-medium ${
                    onSale ? 'text-[#E57373]' : 'text-[#F5F1E9]'
                  }`}
                >
                  {formatCurrency(
                    current,
                    settings.currency_symbol,
                    settings.currency_code
                  )}
                </span>

                {onSale && original && (
                  <span className="text-base text-[#AAA49A] line-through">
                    {formatCurrency(
                      original,
                      settings.currency_symbol,
                      settings.currency_code
                    )}
                  </span>
                )}
              </div>

              {product.short_description && (
                <p className="mt-5 text-[15px] leading-relaxed text-[#AAA49A]">
                  {product.short_description}
                </p>
              )}

              {/* Color Selection */}
              <div className="mt-8">
                <div className="flex items-center justify-between">
                  <span className="label-tracked text-[#C6AD87]">Color</span>
                  <span className="text-xs font-medium text-[#F5F1E9]">
                    {selectedColor}
                  </span>
                </div>

                <div className="mt-3 flex items-center gap-3">
                  {DEFAULT_COLORS.map((color) => {
                    const active = selectedColor === color.name;

                    return (
                      <button
                        key={color.name}
                        type="button"
                        onClick={() => setSelectedColor(color.name)}
                        aria-label={color.name}
                        style={{ backgroundColor: color.hex }}
                        className={`relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border-2 transition-all ${
                          active
                            ? 'border-[#C6AD87] ring-2 ring-[#C6AD87]/25 scale-105'
                            : 'border-[#514A40] hover:border-[#C6AD87]'
                        }`}
                      >
                        {active && (
                          <Check
                            className={`h-4 w-4 ${
                              color.name === 'Chalk'
                                ? 'text-[#111111]'
                                : 'text-white'
                            }`}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Size Selection */}
              {showSizes && (
                <div className="mt-7">
                  <div className="flex items-center justify-between">
                    <span className="label-tracked text-[#C6AD87]">Size</span>
                    <span className="cursor-pointer text-xs text-[#AAA49A] underline underline-offset-4 hover:text-[#C6AD87]">
                      Size Guide
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {DEFAULT_SIZES.map((size) => {
                      const active = selectedSize === size;

                      return (
                        <button
                          key={size}
                          type="button"
                          onClick={() => setSelectedSize(size)}
                          className={`h-12 min-w-[58px] cursor-pointer rounded-md border px-4 text-xs font-medium tracking-[0.06em] transition-colors ${
                            active
                              ? 'border-[#C6AD87] bg-[#C6AD87] text-[#111111]'
                              : 'border-[#514A40] bg-[#1B1B1B] text-[#E9E5DE] hover:border-[#C6AD87] hover:text-[#C6AD87]'
                          }`}
                        >
                          {size}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Quantity and Buttons */}
              <div className="mt-8 flex items-center gap-3">
                <div className="inline-flex h-14 items-center rounded-md border border-[#514A40] bg-[#1B1B1B]">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="cursor-pointer px-4 text-[#AAA49A] hover:text-[#C6AD87]"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="h-4 w-4" />
                  </button>

                  <span className="min-w-[32px] text-center text-sm font-medium text-[#F5F1E9]">
                    {quantity}
                  </span>

                  <button
                    type="button"
                    onClick={() =>
                      setQuantity((q) => Math.min(maxStock || 99, q + 1))
                    }
                    disabled={quantity >= (maxStock || 99)}
                    className="cursor-pointer px-4 text-[#AAA49A] hover:text-[#C6AD87] disabled:opacity-40"
                    aria-label="Increase quantity"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <Button
                  variant="primary"
                  size="lg"
                  fullWidth
                  disabled={outOfStock}
                  onClick={handleAddToCart}
                  className="!border-[#C6AD87] !bg-[#C6AD87] !bg-none !text-[#111111] hover:!bg-[#D6C09D]"
                >
                  <ShoppingBag className="h-4 w-4" />
                  {outOfStock ? 'Out of Stock' : 'Add to Bag'}
                </Button>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.88 }}
                  onClick={() => toggleWishlist(product.id, product.title)}
                  aria-label="Toggle wishlist"
                  className="flex h-14 w-14 shrink-0 cursor-pointer items-center justify-center rounded-md border border-[#514A40] bg-[#1B1B1B] transition-colors hover:border-[#C6AD87]"
                >
                  <Heart
                    className={`h-5 w-5 ${
                      wishlisted
                        ? 'fill-[#E57373] text-[#E57373]'
                        : 'text-[#E9E5DE]'
                    }`}
                    strokeWidth={1.6}
                  />
                </motion.button>
              </div>

              {product.stock_quantity > 0 && product.stock_quantity < 10 && (
                <p className="mt-3 text-xs text-[#C6AD87]">
                  Only {product.stock_quantity} remaining in stock.
                </p>
              )}

              {/* Guarantees */}
              <div className="mt-8 grid grid-cols-3 gap-3 border-y border-[#39332B] py-5 text-center">
                <div className="flex flex-col items-center gap-1.5">
                  <Truck className="h-4 w-4 text-[#C6AD87]" strokeWidth={1.5} />
                  <span className="text-[11px] text-[#AAA49A]">
                    Free over ₹5,000
                  </span>
                </div>

                <div className="flex flex-col items-center gap-1.5">
                  <RefreshCw className="h-4 w-4 text-[#C6AD87]" strokeWidth={1.5} />
                  <span className="text-[11px] text-[#AAA49A]">
                    30-Day Returns
                  </span>
                </div>

                <div className="flex flex-col items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-[#C6AD87]" strokeWidth={1.5} />
                  <span className="text-[11px] text-[#AAA49A]">
                    2-Year Warranty
                  </span>
                </div>
              </div>

              {/* Accordions */}
              <div className="mt-4 rounded-md border border-[#39332B] bg-[#1B1B1B] px-4">
                <Accordion
                  defaultOpenId="desc"
                  items={[
                    {
                      id: 'desc',
                      title: 'Description',
                      content: (
                        <div
                          className="prose prose-sm max-w-none text-[#AAA49A] prose-headings:text-[#F5F1E9] prose-strong:text-[#E9E5DE]"
                          dangerouslySetInnerHTML={{
                            __html: sanitizeHtml(
                              product.description ||
                                product.short_description ||
                                ''
                            ),
                          }}
                        />
                      ),
                    },
                    {
                      id: 'specs',
                      title: 'Specifications',
                      content:
                        specs.length > 0 ? (
                          <table className="w-full text-sm">
                            <tbody className="divide-y divide-[#39332B]">
                              {specs.map(([key, val]) => (
                                <tr key={key}>
                                  <td className="py-2.5 font-medium text-[#F5F1E9]">
                                    {key}
                                  </td>
                                  <td className="py-2.5 text-right text-[#AAA49A]">
                                    {val}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        ) : (
                          <p className="text-[#AAA49A]">
                            Crafted in small batches according to studio specifications.
                          </p>
                        ),
                    },
                    {
                      id: 'shipping',
                      title: 'Shipping & Returns',
                      content: (
                        <p className="text-[#AAA49A]">
                          Orders dispatch within 24 hours in plastic-free archival packaging.
                          Complimentary express shipping applies above ₹5,000.
                          Unworn items may be returned within 30 days for a full refund or exchange.
                        </p>
                      ),
                    },
                  ]}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Customer Reviews */}
        <section className="mt-24 border-t border-[#39332B] pt-16">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">

            <div className="space-y-6 lg:col-span-4">
              <div>
                <p className="label-tracked text-[#C6AD87]">Client Reviews</p>
                <h2 className="mt-2 font-serif text-3xl text-[#F5F1E9]">
                  {(product.rating_avg || 5).toFixed(1)} out of 5
                </h2>
                <p className="mt-1 text-sm text-[#AAA49A]">
                  Based on {reviews.length} review
                  {reviews.length === 1 ? '' : 's'}
                </p>
              </div>

              <div className="space-y-2.5">
                {ratingBreakdown.map((row) => (
                  <div key={row.star} className="flex items-center gap-3 text-xs">
                    <span className="w-8 text-[#AAA49A]">{row.star}★</span>

                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#292929]">
                      <div
                        className="h-full rounded-full bg-[#C6AD87] transition-all"
                        style={{ width: `${row.pct}%` }}
                      />
                    </div>

                    <span className="w-8 text-right text-[#AAA49A]">
                      {row.count}
                    </span>
                  </div>
                ))}
              </div>

              {/* Write Review */}
              <form
                onSubmit={handleSubmitReview}
                className="space-y-4 border border-[#39332B] bg-[#1B1B1B] p-6"
              >
                <h3 className="font-serif text-xl text-[#F5F1E9]">
                  Write a Review
                </h3>

                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRevRating(n)}
                      className="cursor-pointer p-0.5"
                      aria-label={`Rate ${n} stars`}
                    >
                      <Star
                        className={`h-5 w-5 ${
                          n <= revRating
                            ? 'fill-[#C6AD87] text-[#C6AD87]'
                            : 'text-[#514A40]'
                        }`}
                      />
                    </button>
                  ))}
                </div>

                <FloatingInput
                  label="Headline"
                  value={revTitle}
                  onChange={(e) => setRevTitle(e.target.value)}
                />

                <FloatingTextarea
                  label="Share your impression"
                  rows={3}
                  required
                  value={revBody}
                  onChange={(e) => setRevBody(e.target.value)}
                />

                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  fullWidth
                  loading={submittingReview}
                  className="!border-[#C6AD87] !bg-[#C6AD87] !bg-none !text-[#111111]"
                >
                  Submit Review
                </Button>
              </form>
            </div>

            <div className="space-y-6 lg:col-span-8">
              {reviews.length === 0 ? (
                <p className="text-sm text-[#AAA49A]">
                  No reviews yet. Be the first to share your thoughts.
                </p>
              ) : (
                reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="border border-[#39332B] bg-[#1B1B1B] p-6"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-medium text-[#F5F1E9]">
                            {rev.author_name || 'Verified Client'}
                          </span>

                          {rev.is_verified && (
                            <span className="rounded-full border border-[#514A40] bg-[#29251F] px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.06em] text-[#C6AD87]">
                              Verified Purchase
                            </span>
                          )}
                        </div>

                        <div className="mt-1 flex items-center gap-0.5">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              className={`h-3.5 w-3.5 ${
                                i < rev.rating
                                  ? 'fill-[#C6AD87] text-[#C6AD87]'
                                  : 'text-[#514A40]'
                              }`}
                            />
                          ))}
                        </div>
                      </div>

                      <span className="text-xs text-[#AAA49A]">
                        {formatDate(rev.created_at)}
                      </span>
                    </div>

                    {rev.title && (
                      <h4 className="mt-3 font-serif text-lg text-[#F5F1E9]">
                        {rev.title}
                      </h4>
                    )}

                    <p className="mt-2 text-sm leading-relaxed text-[#AAA49A]">
                      {rev.body}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <section className="mt-24 border-t border-[#39332B] pt-16">
            <div className="mb-10">
              <p className="label-tracked text-[#C6AD87]">Pair With</p>
              <h2 className="mt-2 font-serif text-3xl text-[#F5F1E9]">
                Related Objects
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
              {relatedProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
