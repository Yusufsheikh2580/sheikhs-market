
'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Package,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';

export default function OrderConfirmationPage({
  params,
}: {
  params: { orderNumber: string };
}) {
  return (
    <div className="min-h-[80vh] bg-[#111111] px-5 py-16 text-center text-[#E9E5DE] sm:py-24">
      <div className="mx-auto flex max-w-2xl flex-col items-center">

        {/* Success Icon */}
        <motion.div
          initial={{ scale: 0.7, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className="relative flex h-28 w-28 items-center justify-center rounded-full border border-[#C6AD87]/40 bg-[#30291F]/40"
        >
          <motion.svg
            viewBox="0 0 80 80"
            className="h-20 w-20 text-[#C6AD87]"
          >
            <motion.circle
              cx="40"
              cy="40"
              r="36"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeDasharray="227"
              initial={{ strokeDashoffset: 227, opacity: 0 }}
              animate={{ strokeDashoffset: 0, opacity: 1 }}
              transition={{
                duration: 0.65,
                ease: [0.25, 0.1, 0.25, 1],
              }}
            />

            <motion.path
              d="M25 41 L35 51 L56 30"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="48"
              initial={{ strokeDashoffset: 48, opacity: 0 }}
              animate={{ strokeDashoffset: 0, opacity: 1 }}
              transition={{
                duration: 0.45,
                delay: 0.45,
                ease: 'easeOut',
              }}
            />
          </motion.svg>

          <Sparkles className="absolute -right-2 -top-2 h-6 w-6 text-[#D6C09D]" />
        </motion.div>

        {/* Main Message */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.6 }}
        >
          <p className="mt-9 text-[10px] font-semibold uppercase tracking-[0.35em] text-[#C6AD87]">
            Order Successfully Placed
          </p>

          <h1 className="mt-4 font-serif text-4xl leading-tight text-[#F5F1E9] sm:text-5xl">
            Thank You for Your Order
          </h1>

          <p className="mx-auto mt-5 max-w-md text-sm leading-7 text-[#AAA49A]">
            Your selected pieces are now part of your Sheikh&apos;s Market experience.
            We appreciate your trust and look forward to delivering your
            order.
          </p>
        </motion.div>

        {/* Order Details */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.65, duration: 0.5 }}
          className="mt-12 w-full rounded-lg border border-[#C6AD87]/30 bg-[#191919] p-6 text-left sm:p-8"
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-5">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#C6AD87]">
                Order Details
              </p>

              <p className="mt-2 font-serif text-2xl text-[#F5F1E9]">
                Order Confirmed
              </p>
            </div>

            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#C6AD87]/30 bg-[#30291F]/50">
              <Package className="h-5 w-5 text-[#D6C09D]" />
            </div>
          </div>

          <div className="mt-6 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#88837B]">
                Order Number
              </p>

              <p className="mt-2 break-all font-serif text-xl text-[#D6C09D]">
                {params.orderNumber}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#242424]">
                <Package className="h-5 w-5 text-[#C6AD87]" />
              </div>

              <div>
                <p className="text-xs text-[#88837B]">
                  Estimated Delivery
                </p>

                <p className="mt-1 text-sm font-medium text-[#F5F1E9]">
                  4–6 Business Days
                </p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Security Message */}
        <div className="mt-7 flex max-w-md items-start gap-3 rounded-md border border-white/10 bg-[#191919] p-4 text-left">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#9BBE9E]" />

          <p className="text-xs leading-6 text-[#AAA49A]">
            Keep your order number handy to check your order details and
            delivery status.
          </p>
        </div>

        {/* Action Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.85, duration: 0.5 }}
          className="mt-10 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row"
        >
          <Link href="/products" className="w-full sm:w-auto">
            <Button variant="accent" size="lg" fullWidth>
              <ShoppingBag className="h-4 w-4" />
              Continue Shopping
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>

          <Link href="/account/orders" className="w-full sm:w-auto">
            <Button variant="outline" size="lg" fullWidth>
              Track Order
            </Button>
          </Link>
        </motion.div>

        {/* Footer */}
        <div className="mt-16 border-t border-white/10 pt-7">
          <p className="font-serif text-lg tracking-[0.25em] text-[#D6C09D]">
            Sheikh&apos;s Market
          </p>

          <p className="mt-2 text-[9px] uppercase tracking-[0.25em] text-[#77716A]">
            Objects of enduring utility and quiet form.
          </p>
        </div>
      </div>
    </div>
  );
}
