
import React from 'react';
import type { Metadata } from 'next';
import { Accordion } from '@/components/ui/Accordion';

export const metadata: Metadata = {
  title: 'FAQ',
};

const FAQS = [
  {
    id: 'shipping',
    title: 'How long does shipping take?',
    content:
      'Orders are dispatched from our Mumbai studio within 24 business hours. Standard courier delivery arrives in 4–6 business days; Express Air arrives in 1–2 business days.',
  },
  {
    id: 'returns',
    title: 'What is your return & exchange policy?',
    content:
      'Unworn, unused objects in original archival packaging may be returned or exchanged within 30 days of delivery. Contact our concierge to schedule a complimentary pickup.',
  },
  {
    id: 'payments',
    title: 'Which payment methods are accepted?',
    content:
      'All payments are securely processed via Razorpay. We accept UPI, Visa, Mastercard, RuPay, American Express, NetBanking, and major digital wallets.',
  },
  {
    id: 'care',
    title: 'How should I care for vegetable-tanned leather and merino wool?',
    content:
      'Merino garments should be aired between wears and hand-washed cold with mild wool detergent. Full-grain leather will naturally deepen in color with sunlight and touch; condition sparingly once or twice a year.',
  },
  {
    id: 'warranty',
    title: 'Do timepieces include a warranty?',
    content:
      "Every Sheikh's Market timepiece carries a 2-year international craftsmanship warranty covering movement and case integrity.",
  },
];

export default function FaqPage() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-16 lg:py-24">
      <p className="label-tracked text-ink-secondary">Support</p>

      <h1 className="mt-3 font-serif text-[40px] text-ink-primary lg:text-[48px]">
        Frequently Asked Questions
      </h1>

      <div className="mt-12">
        <Accordion items={FAQS} defaultOpenId="shipping" />
      </div>
    </div>
  );
}
