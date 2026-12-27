
import React from 'react';
import { notFound } from 'next/navigation';

const POLICIES: Record<
  string,
  {
    title: string;
    updated: string;
    sections: { heading: string; body: string }[];
  }
> = {
  shipping: {
    title: 'Shipping Policy',
    updated: 'January 2026',
    sections: [
      {
        heading: 'Dispatch Windows',
        body: 'All in-stock orders placed before 2:00 PM IST ship the same business day from our Ballard Estate fulfillment studio.',
      },
      {
        heading: 'Rates & Thresholds',
        body: 'Standard courier shipping is complimentary on all orders exceeding ₹5,000. Express Air shipping is available nationwide for a flat fee of ₹550.',
      },
      {
        heading: 'Packaging',
        body: 'Orders travel in recyclable kraft boxes, unbleached cotton dust bags, and plastic-free protective fillers.',
      },
    ],
  },

  returns: {
    title: 'Returns & Exchanges Policy',
    updated: 'January 2026',
    sections: [
      {
        heading: '30-Day Window',
        body: 'Returns and exchanges are accepted within 30 calendar days from delivery for items in original, unused condition with all tags attached.',
      },
      {
        heading: 'Refunds',
        body: 'Once inspected by our studio team, refunds are issued back to the original Razorpay payment method within 5–7 business days.',
      },
    ],
  },

  privacy: {
    title: 'Privacy Policy',
    updated: 'January 2026',
    sections: [
      {
        heading: 'Information We Collect',
        body: 'We collect only the contact, shipping, and account details necessary to fulfill orders, provide concierge support, and maintain your wishlist.',
      },
      {
        heading: 'Payment Security',
        body: 'Payment details are handled directly by Razorpay under PCI-DSS compliance and are never stored on our servers.',
      },
    ],
  },

  terms: {
    title: 'Terms of Service',
    updated: 'January 2026',
    sections: [
      {
        heading: 'Pricing & Availability',
        body: 'All listed prices are subject to applicable taxes as displayed at checkout. Small-batch editions may sell out without prior notice.',
      },
      {
        heading: 'Intellectual Property',
        body: "All photography, product designs, copy, and brand marks remain the exclusive property of Sheikh's Market.",
      },
    ],
  },
};

export default function PolicyPage({
  params,
}: {
  params: { slug: string };
}) {
  const policy = POLICIES[params.slug];

  if (!policy) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-3xl px-6 py-16 lg:py-24">
      <p className="label-tracked text-ink-secondary">
        Last Updated {policy.updated}
      </p>

      <h1 className="mt-3 font-serif text-[40px] text-ink-primary lg:text-[48px]">
        {policy.title}
      </h1>

      <div className="mt-12 space-y-10">
        {policy.sections.map((section) => (
          <div key={section.heading}>
            <h2 className="font-serif text-2xl text-ink-primary">
              {section.heading}
            </h2>

            <p className="mt-3 text-[15px] leading-[1.7] text-ink-secondary">
              {section.body}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
