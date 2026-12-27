
'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import Script from 'next/script';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Lock,
  ShieldCheck,
  ArrowLeft,
  ArrowRight,
  ShoppingBag,
  Truck,
  CreditCard,
  MapPin,
  PackageCheck,
} from 'lucide-react';
import type { ShippingMethod } from '@/types';
import { useCart } from '@/components/providers/CartProvider';
import { useAuth } from '@/components/providers/AuthProvider';
import { useSiteSettings } from '@/components/providers/SiteSettingsProvider';
import { useToast } from '@/components/providers/ToastProvider';
import { Button } from '@/components/ui/Button';
import { FloatingInput } from '@/components/ui/Input';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatCurrency } from '@/lib/utils';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

const STEPS = [
  { label: 'Shipping', icon: Truck },
  { label: 'Payment', icon: CreditCard },
  { label: 'Review', icon: PackageCheck },
];

export function CheckoutClient({
  shippingMethods,
}: {
  shippingMethods: ShippingMethod[];
}) {
  const router = useRouter();

  const { items, subtotal, couponCode, couponDiscount, clearCart } = useCart();
  const { user, profile } = useAuth();
  const settings = useSiteSettings();
  const { showToast } = useToast();

  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [selectedMethodId, setSelectedMethodId] = useState(
    shippingMethods[0]?.id || ''
  );

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    address_line1: '',
    address_line2: '',
    city: '',
    state: '',
    zip: '',
    country: 'India',
  });

  useEffect(() => {
    if (profile || user) {
      setForm((prev) => ({
        ...prev,
        full_name: prev.full_name || profile?.full_name || '',
        email: prev.email || user?.email || '',
        phone: prev.phone || profile?.phone || '',
      }));
    }
  }, [profile, user]);

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-container px-6 py-20 lg:px-16">
        <EmptyState
          icon={<ShoppingBag className="h-9 w-9" strokeWidth={1.4} />}
          title="Nothing to check out"
          description="Add pieces from the collection to your bag before proceeding to checkout."
          actionLabel="Browse Collection"
          actionHref="/products"
        />
      </div>
    );
  }

  const method =
    shippingMethods.find((m) => m.id === selectedMethodId) ||
    shippingMethods[0];

  const freeThreshold = method?.free_shipping_threshold;

  const shippingCost =
    freeThreshold && subtotal >= Number(freeThreshold)
      ? 0
      : Number(method?.price || 0);

  const taxable = Math.max(0, subtotal - couponDiscount);

  const taxAmount = settings.tax_inclusive
    ? 0
    : Math.round((taxable * Number(settings.tax_rate)) / 100);

  const grandTotal = taxable + shippingCost + taxAmount;

  const validateShipping = () => {
    if (
      !form.full_name ||
      !form.email ||
      !form.phone ||
      !form.address_line1 ||
      !form.city ||
      !form.state ||
      !form.zip
    ) {
      showToast('Please complete all required shipping fields.', 'error');
      return false;
    }

    return true;
  };

  const handlePlaceOrder = async () => {
    setSubmitting(true);

    try {
      const createRes = await fetch('/api/razorpay/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: form.email,
          shipping_address: {
            full_name: form.full_name,
            phone: form.phone,
            address_line1: form.address_line1,
            address_line2: form.address_line2,
            city: form.city,
            state: form.state,
            zip: form.zip,
            country: form.country,
          },
          shipping_method_id: method?.id || undefined,
          shipping_method: method?.name || 'Standard Courier',
          coupon_code: couponCode,
          items: items.map((i) => ({
            product_id: i.product_id,
            variant_id: i.variant_id,
            quantity: i.quantity,
          })),
        }),
      });

      const orderData = await createRes.json();

      if (!createRes.ok) {
        showToast(orderData.error || 'Could not initialize order', 'error');
        setSubmitting(false);
        return;
      }

      if (orderData.demoMode === true) {
        const verifyRes = await fetch('/api/razorpay/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            orderId: orderData.orderId,
            orderNumber: orderData.orderNumber,
          }),
        });

        if (!verifyRes.ok) {
          const verifyErr = await verifyRes.json().catch(() => ({}));

          showToast(
            verifyErr.error || 'Demo checkout verification failed.',
            'error'
          );

          setSubmitting(false);
          return;
        }

        clearCart();
        router.push(`/order-confirmation/${orderData.orderNumber}`);
        return;
      }

      if (!window.Razorpay || !orderData.razorpayOrderId || !orderData.keyId) {
        showToast(
          'Unable to load the Razorpay payment window. Your order has not been charged or marked paid. Please disable any blockers and try again.',
          'error'
        );

        setSubmitting(false);
        return;
      }

      const razorpay = new window.Razorpay({
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency,
        name: settings.site_name,
        description: `Order ${orderData.orderNumber}`,
        order_id: orderData.razorpayOrderId,

        prefill: {
          name: form.full_name,
          email: form.email,
          contact: form.phone,
        },

        theme: {
          color: '#C6AD87',
        },

        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          const verifyRes = await fetch('/api/razorpay/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              orderId: orderData.orderId,
              orderNumber: orderData.orderNumber,
              ...response,
            }),
          });

          if (verifyRes.ok) {
            clearCart();
            router.push(`/order-confirmation/${orderData.orderNumber}`);
          } else {
            showToast(
              'Payment verification failed. Contact support.',
              'error'
            );

            setSubmitting(false);
          }
        },

        modal: {
          ondismiss: () => setSubmitting(false),
        },
      });

      razorpay.open();
    } catch {
      showToast(
        'Checkout encountered an error. Please try again.',
        'error'
      );

      setSubmitting(false);
    }
  };

  const inputClass = 'checkout-dark-input';

  return (
    <>
      <Script
        src="https://checkout.razorpay.com/v1/checkout.js"
        strategy="lazyOnload"
      />

      <div className="min-h-screen bg-[#111111] text-[#E9E5DE]">
        <div className="mx-auto max-w-container px-5 py-10 sm:px-8 lg:px-16 lg:py-16">

          {/* Header */}
          <div className="mb-10 flex flex-wrap items-center justify-between gap-5 border-b border-[#C6AD87]/20 pb-7">
            <div>
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.3em] text-[#C6AD87]">
                Secure Checkout
              </p>

              <h1 className="font-serif text-3xl text-[#F5F1E9] sm:text-4xl">
                Complete Your Order
              </h1>

              <p className="mt-2 text-sm text-[#AAA49A]">
                A refined shopping experience, right to your doorstep.
              </p>
            </div>

            <Link
              href="/cart"
              className="hidden items-center gap-2 text-xs uppercase tracking-[0.12em] text-[#AAA49A] transition-colors hover:text-[#D6C09D] sm:inline-flex"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Bag
            </Link>
          </div>

          {/* Progress Steps */}
          <div className="mb-12 rounded-lg border border-[#C6AD87]/20 bg-[#191919] p-5 sm:p-7">
            <div className="flex items-center justify-between gap-2">
              {STEPS.map((item, idx) => {
                const done = idx < step;
                const active = idx === step;
                const Icon = item.icon;

                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => idx < step && setStep(idx)}
                    disabled={idx > step}
                    className="flex items-center gap-2.5 disabled:cursor-default sm:gap-3"
                  >
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-all ${
                        done
                          ? 'border-[#C6AD87] bg-[#C6AD87] text-[#111111]'
                          : active
                          ? 'border-[#C6AD87] bg-[#30291F] text-[#D6C09D]'
                          : 'border-white/10 bg-[#222222] text-[#777777]'
                      }`}
                    >
                      {done ? (
                        <Check className="h-4 w-4" />
                      ) : (
                        <Icon className="h-4 w-4" />
                      )}
                    </span>

                    <span
                      className={`hidden text-[10px] font-semibold uppercase tracking-[0.15em] sm:block ${
                        active || done
                          ? 'text-[#D6C09D]'
                          : 'text-[#777777]'
                      }`}
                    >
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-5 h-[2px] overflow-hidden bg-white/10">
              <motion.div
                animate={{
                  width: `${((step + 1) / STEPS.length) * 100}%`,
                }}
                transition={{ duration: 0.35 }}
                className="h-full bg-[#C6AD87]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">

            {/* Left Side */}
            <div className="lg:col-span-7">
              <AnimatePresence mode="wait">

                {/* SHIPPING STEP */}
                {step === 0 && (
                  <motion.div
                    key="step-0"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    className="space-y-7"
                  >
                    <div className="rounded-lg border border-[#C6AD87]/20 bg-[#191919] p-5 sm:p-8">
                      <div className="mb-7 flex items-center gap-3 border-b border-white/10 pb-5">
                        <MapPin className="h-5 w-5 text-[#C6AD87]" />

                        <div>
                          <h2 className="font-serif text-2xl text-[#F5F1E9]">
                            Shipping Address
                          </h2>

                          <p className="mt-1 text-xs text-[#88837B]">
                            Enter the details for your delivery.
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                        <div className={inputClass}>
                          <FloatingInput
                            label="Full name *"
                            required
                            value={form.full_name}
                            onChange={(e) =>
                              setForm({ ...form, full_name: e.target.value })
                            }
                          />
                        </div>

                        <div className={inputClass}>
                          <FloatingInput
                            label="Email address *"
                            type="email"
                            required
                            value={form.email}
                            onChange={(e) =>
                              setForm({ ...form, email: e.target.value })
                            }
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <FloatingInput
                            label="Phone number *"
                            type="tel"
                            required
                            value={form.phone}
                            onChange={(e) =>
                              setForm({ ...form, phone: e.target.value })
                            }
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <FloatingInput
                            label="Address line 1 *"
                            required
                            value={form.address_line1}
                            onChange={(e) =>
                              setForm({
                                ...form,
                                address_line1: e.target.value,
                              })
                            }
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <FloatingInput
                            label="Apartment, suite, etc. (optional)"
                            value={form.address_line2}
                            onChange={(e) =>
                              setForm({
                                ...form,
                                address_line2: e.target.value,
                              })
                            }
                          />
                        </div>

                        <FloatingInput
                          label="City *"
                          required
                          value={form.city}
                          onChange={(e) =>
                            setForm({ ...form, city: e.target.value })
                          }
                        />

                        <FloatingInput
                          label="State / Province *"
                          required
                          value={form.state}
                          onChange={(e) =>
                            setForm({ ...form, state: e.target.value })
                          }
                        />

                        <FloatingInput
                          label="PIN / Postal code *"
                          required
                          value={form.zip}
                          onChange={(e) =>
                            setForm({ ...form, zip: e.target.value })
                          }
                        />

                        <FloatingInput
                          label="Country *"
                          required
                          value={form.country}
                          onChange={(e) =>
                            setForm({ ...form, country: e.target.value })
                          }
                        />
                      </div>
                    </div>

                    {/* Shipping Methods */}
                    <div className="rounded-lg border border-[#C6AD87]/20 bg-[#191919] p-5 sm:p-8">
                      <div className="mb-6 flex items-center gap-3">
                        <Truck className="h-5 w-5 text-[#C6AD87]" />

                        <div>
                          <h3 className="font-serif text-xl text-[#F5F1E9]">
                            Shipping Method
                          </h3>

                          <p className="mt-1 text-xs text-[#88837B]">
                            Select your preferred delivery option.
                          </p>
                        </div>
                      </div>

                      <div className="space-y-3">
                        {shippingMethods.map((m) => {
                          const isFree =
                            m.free_shipping_threshold &&
                            subtotal >= Number(m.free_shipping_threshold);

                          const selected = m.id === selectedMethodId;

                          return (
                            <label
                              key={m.id}
                              className={`flex cursor-pointer items-center justify-between gap-4 rounded-md border p-4 transition-all ${
                                selected
                                  ? 'border-[#C6AD87] bg-[#30291F]/60'
                                  : 'border-white/10 bg-[#202020] hover:border-[#C6AD87]/50'
                              }`}
                            >
                              <div className="flex items-start gap-3">
                                <input
                                  type="radio"
                                  name="shippingMethod"
                                  checked={selected}
                                  onChange={() =>
                                    setSelectedMethodId(m.id)
                                  }
                                  className="mt-1 accent-[#C6AD87]"
                                />

                                <div>
                                  <p className="text-sm font-medium text-[#F5F1E9]">
                                    {m.name}
                                  </p>

                                  <p className="mt-1 text-xs text-[#AAA49A]">
                                    {m.estimated_delivery}
                                    {m.description
                                      ? ` · ${m.description}`
                                      : ''}
                                  </p>
                                </div>
                              </div>

                              <span className="shrink-0 text-sm font-semibold text-[#D6C09D]">
                                {isFree || Number(m.price) === 0
                                  ? 'Free'
                                  : formatCurrency(
                                      Number(m.price),
                                      settings.currency_symbol,
                                      settings.currency_code
                                    )}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </div>

                    <Button
                      variant="accent"
                      size="lg"
                      fullWidth
                      onClick={() => validateShipping() && setStep(1)}
                    >
                      Continue to Payment
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </motion.div>
                )}

                {/* PAYMENT STEP */}
                {step === 1 && (
                  <motion.div
                    key="step-1"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    className="rounded-lg border border-[#C6AD87]/20 bg-[#191919] p-5 sm:p-8"
                  >
                    <div className="mb-8 flex items-center gap-3 border-b border-white/10 pb-5">
                      <CreditCard className="h-5 w-5 text-[#C6AD87]" />

                      <div>
                        <h2 className="font-serif text-2xl text-[#F5F1E9]">
                          Payment Method
                        </h2>

                        <p className="mt-1 text-xs text-[#88837B]">
                          Secure and convenient payment options.
                        </p>
                      </div>
                    </div>

                    <div className="rounded-lg border border-[#C6AD87] bg-[#30291F]/50 p-5 sm:p-6">
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <p className="text-base font-semibold text-[#F5F1E9]">
                            Razorpay Secure Checkout
                          </p>

                          <p className="mt-2 text-xs leading-6 text-[#AAA49A]">
                            Pay securely with UPI, Credit / Debit Cards,
                            NetBanking, or Wallets.
                          </p>
                        </div>

                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#C6AD87]/30 bg-[#202020]">
                          <Lock className="h-5 w-5 text-[#D6C09D]" />
                        </div>
                      </div>

                      <div className="mt-6 flex flex-wrap gap-2">
                        {['UPI', 'VISA', 'MASTERCARD', 'RUPAY', 'NETBANKING'].map(
                          (name) => (
                            <span
                              key={name}
                              className="rounded border border-white/10 bg-[#202020] px-3 py-2 text-[9px] font-semibold tracking-wider text-[#C6AD87]"
                            >
                              {name}
                            </span>
                          )
                        )}
                      </div>
                    </div>

                    <div className="mt-7 flex items-start gap-3 rounded-md border border-white/10 bg-[#202020] p-4">
                      <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#9BBE9E]" />

                      <p className="text-xs leading-6 text-[#AAA49A]">
                        Your payment is processed securely. Payment
                        verification is performed by the server before
                        your order is confirmed.
                      </p>
                    </div>

                    <div className="mt-8 flex gap-3">
                      <Button
                        variant="outline"
                        size="lg"
                        onClick={() => setStep(0)}
                      >
                        <ArrowLeft className="h-4 w-4" />
                        Back
                      </Button>

                      <Button
                        variant="accent"
                        size="lg"
                        fullWidth
                        onClick={() => setStep(2)}
                      >
                        Review Order
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </motion.div>
                )}

                {/* REVIEW STEP */}
                {step === 2 && (
                  <motion.div
                    key="step-2"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    className="rounded-lg border border-[#C6AD87]/20 bg-[#191919] p-5 sm:p-8"
                  >
                    <div className="mb-7 flex items-center gap-3 border-b border-white/10 pb-5">
                      <PackageCheck className="h-5 w-5 text-[#C6AD87]" />

                      <div>
                        <h2 className="font-serif text-2xl text-[#F5F1E9]">
                          Review &amp; Place Order
                        </h2>

                        <p className="mt-1 text-xs text-[#88837B]">
                          Check your details before placing your order.
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-6 rounded-lg border border-white/10 bg-[#202020] p-5 sm:grid-cols-2">
                      <div>
                        <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#C6AD87]">
                          Deliver To
                        </p>

                        <p className="font-medium text-[#F5F1E9]">
                          {form.full_name}
                        </p>

                        <p className="mt-2 text-sm text-[#AAA49A]">
                          {form.address_line1}
                        </p>

                        {form.address_line2 && (
                          <p className="text-sm text-[#AAA49A]">
                            {form.address_line2}
                          </p>
                        )}

                        <p className="text-sm text-[#AAA49A]">
                          {form.city}, {form.state} {form.zip}
                        </p>

                        <p className="text-sm text-[#AAA49A]">
                          {form.country}
                        </p>

                        <p className="mt-3 text-sm text-[#AAA49A]">
                          {form.phone}
                        </p>
                      </div>

                      <div>
                        <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#C6AD87]">
                          Shipping &amp; Payment
                        </p>

                        <p className="font-medium text-[#F5F1E9]">
                          {method?.name}
                        </p>

                        <p className="mt-1 text-sm text-[#AAA49A]">
                          {method?.estimated_delivery}
                        </p>

                        <p className="mt-4 font-medium text-[#F5F1E9]">
                          Razorpay Checkout
                        </p>

                        <p className="mt-1 break-all text-xs text-[#AAA49A]">
                          {form.email}
                        </p>
                      </div>
                    </div>

                    <div className="mt-8 flex gap-3">
                      <Button
                        variant="outline"
                        size="lg"
                        onClick={() => setStep(1)}
                      >
                        <ArrowLeft className="h-4 w-4" />
                        Back
                      </Button>

                      <Button
                        variant="accent"
                        size="lg"
                        fullWidth
                        loading={submitting}
                        onClick={handlePlaceOrder}
                      >
                        <Lock className="h-4 w-4" />
                        Place Order ·{' '}
                        {formatCurrency(
                          grandTotal,
                          settings.currency_symbol,
                          settings.currency_code
                        )}
                      </Button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* RIGHT ORDER SUMMARY */}
            <aside className="lg:col-span-5">
              <div className="sticky top-24 rounded-lg border border-[#C6AD87]/25 bg-[#191919] p-5 sm:p-7">
                <div className="flex items-center justify-between border-b border-white/10 pb-5">
                  <h3 className="font-serif text-2xl text-[#F5F1E9]">
                    Order Summary
                  </h3>

                  <ShoppingBag className="h-5 w-5 text-[#C6AD87]" />
                </div>

                <ul className="mt-5 divide-y divide-white/10">
                  {items.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center gap-4 py-4"
                    >
                      <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-sm border border-white/10 bg-[#252525]">
                        <Image
                          src={item.image_url}
                          alt={item.title}
                          fill
                          sizes="64px"
                          className="object-cover"
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate font-serif text-sm text-[#F5F1E9]">
                          {item.title}
                        </p>

                        <p className="mt-1 text-xs text-[#88837B]">
                          Quantity: {item.quantity}
                        </p>

                        <p className="mt-2 text-sm font-medium text-[#D6C09D]">
                          {formatCurrency(
                            item.price * item.quantity,
                            settings.currency_symbol,
                            settings.currency_code
                          )}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>

                {/* Price Details */}
                <div className="mt-5 space-y-4 border-t border-white/10 pt-5 text-sm">
                  <div className="flex justify-between gap-3 text-[#AAA49A]">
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
                    <div className="flex justify-between gap-3 text-[#9BBE9E]">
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

                  <div className="flex justify-between gap-3 text-[#AAA49A]">
                    <span>Shipping</span>

                    <span>
                      {shippingCost === 0
                        ? 'Complimentary'
                        : formatCurrency(
                            shippingCost,
                            settings.currency_symbol,
                            settings.currency_code
                          )}
                    </span>
                  </div>

                  {!settings.tax_inclusive && (
                    <div className="flex justify-between gap-3 text-[#AAA49A]">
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
                </div>

                <div className="mt-6 flex items-center justify-between gap-3 border-t border-[#C6AD87]/30 pt-5">
                  <span className="font-serif text-xl text-[#F5F1E9]">
                    Total
                  </span>

                  <span className="font-serif text-xl font-semibold text-[#D6C09D]">
                    {formatCurrency(
                      grandTotal,
                      settings.currency_symbol,
                      settings.currency_code
                    )}
                  </span>
                </div>

                <div className="mt-6 flex items-center justify-center gap-2 border-t border-white/10 pt-5 text-[10px] uppercase tracking-[0.15em] text-[#88837B]">
                  <Lock className="h-3.5 w-3.5 text-[#C6AD87]" />
                  Secure Checkout
                </div>
              </div>
            </aside>
          </div>

          <div className="mt-10 border-t border-white/10 pt-6 text-center">
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#77716A]">
              Sheikh&apos;s Market · Objects of enduring utility and quiet form.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
