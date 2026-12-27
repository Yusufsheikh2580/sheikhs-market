
'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Plus,
  Minus,
  Trash2,
  ShoppingBag,
  Tag,
  ArrowRight,
} from 'lucide-react';
import { useCart } from '@/components/providers/CartProvider';
import { useSiteSettings } from '@/components/providers/SiteSettingsProvider';
import { useToast } from '@/components/providers/ToastProvider';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatCurrency } from '@/lib/utils';

export default function CartPage() {
  const {
    items,
    removeItem,
    updateQuantity,
    subtotal,
    couponCode,
    couponDiscount,
    applyCoupon,
  } = useCart();

  const settings = useSiteSettings();
  const { showToast } = useToast();

  const [promo, setPromo] = useState(couponCode || '');
  const [applying, setApplying] = useState(false);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promo.trim()) return;

    setApplying(true);

    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: promo.trim(), subtotal }),
      });

      const data = await res.json();

      if (!res.ok) {
        showToast(data.error || 'Invalid coupon', 'error');
        applyCoupon(null, 0);
      } else {
        applyCoupon(data.code, data.discount);
        showToast(`Coupon ${data.code} applied`, 'success');
      }
    } catch {
      showToast('Could not validate coupon', 'error');
    } finally {
      setApplying(false);
    }
  };

  const shipping = subtotal === 0 || subtotal >= 5000 ? 0 : 250;
  const taxable = Math.max(0, subtotal - couponDiscount);
  const tax = settings.tax_inclusive
    ? 0
    : Math.round((taxable * Number(settings.tax_rate)) / 100);
  const total = taxable + shipping + tax;

  return (
    <main className="min-h-screen bg-[#111111] text-[#F5F1E9]">
      <div className="mx-auto max-w-container px-6 py-12 lg:px-16 lg:py-20">

        {/* Page Heading */}
        <div className="border-b border-[#C6AD87]/25 pb-8">
          <p className="label-tracked text-[#C6AD87]">
            Shopping Bag
          </p>

          <h1 className="mt-2 font-serif text-[40px] text-[#F5F1E9] lg:text-[48px]">
            Your Bag
          </h1>

          <p className="mt-2 text-sm text-[#AAA49A]">
            Review your selected pieces before checkout.
          </p>
        </div>

        {items.length === 0 ? (
          <div className="py-12">
            <EmptyState
              icon={<ShoppingBag className="h-9 w-9" strokeWidth={1.4} />}
              title="Your bag is currently empty"
              description="Discover timeless wardrobe staples, vegetable-tanned leather goods, and studio ceramics."
              actionLabel="Continue Shopping"
              actionHref="/products"
            />
          </div>
        ) : (
          <div className="mt-12 grid grid-cols-1 gap-12 lg:grid-cols-12">

            {/* Cart Items */}
            <div className="lg:col-span-8">
              <div className="divide-y divide-[#C6AD87]/20 border-b border-[#C6AD87]/20">

                <AnimatePresence initial={false}>
                  {items.map((item) => (
                    <motion.div
                      key={item.id}
                      layout
                      exit={{ opacity: 0, x: 40, height: 0 }}
                      transition={{ duration: 0.25 }}
                      className="flex gap-5 py-7 sm:gap-6"
                    >
                      <Link
                        href={`/products/${item.slug}`}
                        className="relative h-32 w-24 shrink-0 overflow-hidden border border-[#C6AD87]/20 bg-[#202020] sm:h-40 sm:w-32"
                      >
                        <Image
                          src={item.image_url}
                          alt={item.title}
                          fill
                          sizes="128px"
                          className="object-cover transition-transform duration-500 hover:scale-105"
                        />
                      </Link>

                      <div className="flex flex-1 flex-col justify-between">

                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <Link
                              href={`/products/${item.slug}`}
                              className="font-serif text-lg text-[#F5F1E9] transition-colors hover:text-[#C6AD87] sm:text-xl"
                            >
                              {item.title}
                            </Link>

                            {item.variant_label && (
                              <p className="mt-1 text-xs text-[#AAA49A]">
                                {item.variant_label}
                              </p>
                            )}

                            <p className="mt-2 text-sm text-[#AAA49A]">
                              Unit: {formatCurrency(
                                item.price,
                                settings.currency_symbol,
                                settings.currency_code
                              )}
                            </p>
                          </div>

                          <p className="text-sm font-medium text-[#D6C09D] sm:text-base">
                            {formatCurrency(
                              item.price * item.quantity,
                              settings.currency_symbol,
                              settings.currency_code
                            )}
                          </p>
                        </div>

                        <div className="mt-4 flex items-center justify-between">

                          {/* Quantity */}
                          <div className="inline-flex h-10 items-center border border-[#C6AD87]/30 bg-[#1B1B1B]">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.id, item.quantity - 1)}
                              className="cursor-pointer px-3 text-[#AAA49A] transition-colors hover:text-[#D6C09D]"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>

                            <span className="min-w-[30px] text-center text-sm text-[#F5F1E9]">
                              {item.quantity}
                            </span>

                            <button
                              type="button"
                              onClick={() => updateQuantity(item.id, item.quantity + 1)}
                              disabled={item.quantity >= item.max_stock}
                              className="cursor-pointer px-3 text-[#AAA49A] transition-colors hover:text-[#D6C09D] disabled:opacity-40"
                              aria-label="Increase quantity"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          {/* Remove */}
                          <button
                            type="button"
                            onClick={() => removeItem(item.id)}
                            className="inline-flex cursor-pointer items-center gap-1.5 text-[10px] uppercase tracking-[0.1em] text-[#AAA49A] transition-colors hover:text-[#E57373] sm:text-xs"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Remove
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>

              <Link
                href="/products"
                className="mt-7 inline-flex items-center gap-2 text-xs uppercase tracking-[0.12em] text-[#C6AD87] transition-colors hover:text-[#F5F1E9]"
              >
                Continue Shopping
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {/* Order Summary */}
            <aside className="lg:col-span-4">
              <div className="sticky top-24 space-y-6 border border-[#C6AD87]/25 bg-[#1B1B1B] p-6 shadow-xl sm:p-8">

                <div>
                  <p className="text-[10px] uppercase tracking-[0.2em] text-[#C6AD87]">
                    Your Purchase
                  </p>

                  <h2 className="mt-2 font-serif text-2xl text-[#F5F1E9]">
                    Order Summary
                  </h2>
                </div>

                {/* Coupon */}
                <form onSubmit={handleApplyCoupon} className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#C6AD87]" />

                    <input
                      type="text"
                      value={promo}
                      onChange={(e) => setPromo(e.target.value)}
                      placeholder="Coupon code"
                      className="h-11 w-full border border-[#C6AD87]/30 bg-[#111111] pl-9 pr-3 text-xs uppercase tracking-[0.06em] text-[#F5F1E9] placeholder:text-[#77716A] focus:border-[#C6AD87] focus:outline-none"
                    />
                  </div>

                  <Button
                    type="submit"
                    variant="outline"
                    size="sm"
                    loading={applying}
                    className="h-11 border-[#C6AD87]/50 text-[#D6C09D] hover:bg-[#C6AD87] hover:text-[#111111]"
                  >
                    Apply
                  </Button>
                </form>

                {/* Price Breakdown */}
                <div className="space-y-4 border-t border-[#C6AD87]/20 pt-5 text-sm">

                  <div className="flex justify-between text-[#AAA49A]">
                    <span>Subtotal</span>
                    <span>
                      {formatCurrency(subtotal, settings.currency_symbol, settings.currency_code)}
                    </span>
                  </div>

                  {couponDiscount > 0 && (
                    <div className="flex justify-between text-[#81B89A]">
                      <span>Discount ({couponCode})</span>
                      <span>
                        -{formatCurrency(couponDiscount, settings.currency_symbol, settings.currency_code)}
                      </span>
                    </div>
                  )}

                  <div className="flex justify-between text-[#AAA49A]">
                    <span>Estimated Shipping</span>
                    <span className="text-[#D6C09D]">
                      {shipping === 0
                        ? 'Complimentary'
                        : formatCurrency(shipping, settings.currency_symbol, settings.currency_code)}
                    </span>
                  </div>

                  {!settings.tax_inclusive && (
                    <div className="flex justify-between text-[#AAA49A]">
                      <span>Tax ({settings.tax_rate}%)</span>
                      <span>
                        {formatCurrency(tax, settings.currency_symbol, settings.currency_code)}
                      </span>
                    </div>
                  )}

                  <div className="flex justify-between border-t border-[#C6AD87]/25 pt-5 text-lg font-medium text-[#F5F1E9]">
                    <span>Total</span>
                    <span className="text-[#D6C09D]">
                      {formatCurrency(total, settings.currency_symbol, settings.currency_code)}
                    </span>
                  </div>
                </div>

                {/* Checkout */}
                <Link href="/checkout" className="block">
                  <Button variant="primary" size="lg" fullWidth>
                    Proceed to Checkout
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>

                <div className="border-t border-[#C6AD87]/15 pt-5 text-center">
                  <p className="text-[10px] uppercase tracking-[0.15em] text-[#AAA49A]">
                    Secure Shopping Experience
                  </p>
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
