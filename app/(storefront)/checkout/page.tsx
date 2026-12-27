import React from 'react';
import type { Metadata } from 'next';
import { getShippingMethods } from '@/lib/data';
import { CheckoutClient } from '@/components/storefront/CheckoutClient';

export const metadata: Metadata = {
  title: 'Checkout',
};

export default async function CheckoutPage() {
  const shippingMethods = await getShippingMethods();
  return <CheckoutClient shippingMethods={shippingMethods} />;
}
