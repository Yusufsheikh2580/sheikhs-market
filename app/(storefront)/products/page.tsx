
import React, { Suspense } from 'react';
import type { Metadata } from 'next';

import { getCategories, getProducts } from '@/lib/data';
import { ProductListingClient } from '@/components/storefront/ProductListingClient';
import { ProductGridSkeleton } from '@/components/ui/Skeleton';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'Collection',
  description:
    'Explore our curated collection of apparel, leather goods, home objects, and apothecary.',
};

export default async function ProductsPage() {
  const [products, categories] = await Promise.all([
    getProducts({ limit: 100 }),
    getCategories(),
  ]);

  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-container px-6 py-16 lg:px-16">
          <ProductGridSkeleton count={8} />
        </div>
      }
    >
      <ProductListingClient
        initialProducts={products}
        categories={categories}
      />
    </Suspense>
  );
}
