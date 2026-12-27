
'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Plus, Minus, Trash2, ShoppingBag, Tag } from 'lucide-react';
import { useCart } from '@/components/providers/CartProvider';
import { useSiteSettings } from '@/components/providers/SiteSettingsProvider';
import { useToast } from '@/components/providers/ToastProvider';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatCurrency } from '@/lib/utils';

export function CartDrawer() {
  const {
    items,
    isOpen,
    setIsOpen,
    removeItem,
    updateQuantity,
    subtotal,
    couponCode,
    couponDiscount,
    applyCoupon,
  } = useCart();

  const settings = useSiteSettings();
  const { showToast } = useToast();

  const [promoInput, setPromoInput] = useState(couponCode || '');
  const [applying, setApplying] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    document.body.style.overflow = 'hidden';

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };

    window.addEventListener('keydown', onKey);

    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, setIsOpen]);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!promoInput.trim()) return;

    setApplying(true);

    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: promoInput.trim(),
          subtotal,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        showToast(data.error || 'Invalid coupon code', 'error');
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

  const estimatedShipping =
    subtotal === 0 || subtotal >= 5000 ? 0 : 250;

  const taxable = Math.max(0, subtotal - couponDiscount);

  const taxAmount = settings.tax_inclusive
    ? 0
    : Math.round((taxable * Number(settings.tax_rate)) / 100);

  const grandTotal = taxable + estimatedShipping + taxAmount;

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[90] flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Shopping bag"
        >
          {/* Background Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={() => setIsOpen(false)}
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
          />

          {/* Cart Drawer */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{
              duration: 0.34,
              ease: [0.25, 0.1, 0.25, 1],
            }}
            className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[#C6AD87]/25 bg-[#171717] shadow-modal"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#C6AD87]/20 px-6 py-5">
              <div>
                <h2 className="font-serif text-xl text-[#F5F1E9]">
                  Your Bag
                </h2>

                <p className="mt-1 text-xs text-[#AAA49A]">
                  {items.reduce((s, i) => s + i.quantity, 0)} item(s)
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close bag"
                className="cursor-pointer rounded-md p-2 text-[#AAA49A] transition-colors hover:bg-white/10 hover:text-[#D6C09D]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Cart Body */}
            <div className="flex-1 overflow-y-auto px-6 py-4">
              {items.length === 0 ? (
                <EmptyState
                  icon={
                    <ShoppingBag
                      className="h-8 w-8"
                      strokeWidth={1.4}
                    />
                  }
                  title="Your bag is empty"
                  description="Explore our curated collection of apparel, leather goods, and home objects."
                  actionLabel="Continue Shopping"
                  onAction={() => setIsOpen(false)}
                />
              ) : (
                <motion.ul
                  initial="hidden"
                  animate="visible"
                  variants={{
                    visible: {
                      transition: { staggerChildren: 0.05 },
                    },
                  }}
                  className="divide-y divide-white/10"
                >
                  <AnimatePresence initial={false}>
                    {items.map((item) => (
                      <motion.li
                        key={item.id}
                        layout
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{
                          opacity: 0,
                          x: 50,
                          height: 0,
                          paddingTop: 0,
                          paddingBottom: 0,
                        }}
                        transition={{ duration: 0.25 }}
                        className="flex gap-4 overflow-hidden py-4"
                      >
                        {/* Product Image */}
                        <Link
                          href={`/products/${item.slug}`}
                          onClick={() => setIsOpen(false)}
                          className="relative h-24 w-20 shrink-0 overflow-hidden border border-[#C6AD87]/20 bg-[#242424]"
                        >
                          <Image
                            src={item.image_url}
                            alt={item.title}
                            fill
                            sizes="80px"
                            className="object-cover"
                          />
                        </Link>

                        {/* Product Details */}
                        <div className="flex min-w-0 flex-1 flex-col justify-between">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <Link
                                href={`/products/${item.slug}`}
                                onClick={() => setIsOpen(false)}
                                className="block truncate font-serif text-base text-[#F5F1E9] transition-colors hover:text-[#D6C09D]"
                              >
                                {item.title}
                              </Link>

                              {item.variant_label && (
                                <p className="mt-1 text-xs text-[#AAA49A]">
                                  {item.variant_label}
                                </p>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={() => removeItem(item.id)}
                              aria-label={`Remove ${item.title}`}
                              className="cursor-pointer rounded p-1 text-[#AAA49A] transition-colors hover:bg-white/10 hover:text-[#E57373]"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>

                          {/* Quantity and Price */}
                          <div className="flex items-center justify-between">
                            <div className="inline-flex items-center rounded-md border border-[#C6AD87]/25 bg-[#202020]">
                              <button
                                type="button"
                                onClick={() =>
                                  updateQuantity(item.id, item.quantity - 1)
                                }
                                className="cursor-pointer p-1.5 text-[#AAA49A] transition-colors hover:text-[#D6C09D]"
                                aria-label="Decrease quantity"
                              >
                                <Minus className="h-3 w-3" />
                              </button>

                              <span className="min-w-[28px] text-center text-xs font-medium text-[#F5F1E9]">
                                {item.quantity}
                              </span>

                              <button
                                type="button"
                                onClick={() =>
                                  updateQuantity(item.id, item.quantity + 1)
                                }
                                disabled={item.quantity >= item.max_stock}
                                className="cursor-pointer p-1.5 text-[#AAA49A] transition-colors hover:text-[#D6C09D] disabled:opacity-40"
                                aria-label="Increase quantity"
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>

                            <span className="text-sm font-medium text-[#F5F1E9]">
                              {formatCurrency(
                                item.price * item.quantity,
                                settings.currency_symbol,
                                settings.currency_code
                              )}
                            </span>
                          </div>
                        </div>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </motion.ul>
              )}
            </div>

            {/* Cart Footer */}
            {items.length > 0 && (
              <div className="space-y-4 border-t border-[#C6AD87]/20 bg-[#1B1B1B] p-6">
                {/* Coupon Form */}
                <form
                  onSubmit={handleApplyCoupon}
                  className="flex gap-2"
                >
                  <div className="relative flex-1">
                    <Tag className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#C6AD87]" />

                    <input
                      type="text"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value)}
                      placeholder="Promo code (e.g. WELCOME10)"
                      className="h-10 w-full rounded-md border border-[#C6AD87]/30 bg-[#242424] pl-9 pr-3 text-xs uppercase tracking-[0.06em] text-[#F5F1E9] placeholder:text-[#77736C] focus:border-[#C6AD87] focus:outline-none"
                    />
                  </div>

                  <Button
                    type="submit"
                    variant="outline"
                    size="sm"
                    loading={applying}
                    className="h-10 border-[#C6AD87]/50 text-[#D6C09D] hover:bg-[#C6AD87] hover:text-[#171717]"
                  >
                    Apply
                  </Button>
                </form>

                {/* Price Summary */}
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between text-[#AAA49A]">
                    <span>Subtotal</span>

                    <span>
                      {formatCurrency(
                        subtotal,
                        settings.currency_symbol,
                        settings.currency_code
                      )}
                    </span>
                  </div>

                  {couponDiscount > 0 && (
                    <div className="flex justify-between text-[#81B89A]">
                      <span>Discount ({couponCode})</span>

                      <span>
                        -
                        {formatCurrency(
                          couponDiscount,
                          settings.currency_symbol,
                          settings.currency_code
                        )}
                      </span>
                    </div>
                  )}

                  <div className="flex justify-between text-[#AAA49A]">
                    <span>Estimated Shipping</span>

                    <span>
                      {estimatedShipping === 0
                        ? 'Complimentary'
                        : formatCurrency(
                            estimatedShipping,
                            settings.currency_symbol,
                            settings.currency_code
                          )}
                    </span>
                  </div>

                  {!settings.tax_inclusive && (
                    <div className="flex justify-between text-[#AAA49A]">
                      <span>Tax ({settings.tax_rate}%)</span>

                      <span>
                        {formatCurrency(
                          taxAmount,
                          settings.currency_symbol,
                          settings.currency_code
                        )}
                      </span>
                    </div>
                  )}

                  {/* Grand Total */}
                  <div className="flex justify-between border-t border-[#C6AD87]/25 pt-3 text-base font-medium text-[#F5F1E9]">
                    <span>Total</span>

                    <span className="text-[#D6C09D]">
                      {formatCurrency(
                        grandTotal,
                        settings.currency_symbol,
                        settings.currency_code
                      )}
                    </span>
                  </div>
                </div>

                {/* Checkout Buttons */}
                <div className="grid gap-2">
                  <Link
                    href="/checkout"
                    onClick={() => setIsOpen(false)}
                  >
                    <Button
                      variant="primary"
                      size="lg"
                      fullWidth
                      className="!border !border-[#D6C09D]/40 !bg-[#C6AD87] !text-[#171717] hover:!bg-[#D6C09D]"
                    >
                      Proceed to Checkout
                    </Button>
                  </Link>

                  <Link
                    href="/cart"
                    onClick={() => setIsOpen(false)}
                    className="block py-2 text-center text-xs uppercase tracking-[0.1em] text-[#AAA49A] transition-colors hover:text-[#D6C09D]"
                  >
                    View Full Bag
                  </Link>
                </div>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
