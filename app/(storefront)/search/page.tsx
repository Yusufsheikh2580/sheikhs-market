import React from 'react';
import { getProducts } from '@/lib/data';
import { ProductCard } from '@/components/storefront/ProductCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { Search } from 'lucide-react';

export default async function SearchPage({
  searchParams,
}: {
  searchParams: { q?: string };
}) {
  const query = (searchParams.q || '').trim();
  const products = query ? await getProducts({ search: query, limit: 40 }) : [];

  return (
    <div className="mx-auto max-w-container px-6 py-12 lg:px-16 lg:py-20">
      <div className="border-b border-subtle pb-8">
        <p className="label-tracked text-ink-secondary">Search Results</p>
        <h1 className="mt-2 font-serif text-[36px] text-ink-primary lg:text-[48px]">
          {query ? `“${query}”` : 'Search the Archive'}
        </h1>
        {query && (
          <p className="mt-2 text-sm text-ink-secondary">
            {products.length} matching object{products.length === 1 ? '' : 's'}
          </p>
        )}
      </div>

      <div className="mt-12">
        {products.length === 0 ? (
          <EmptyState
            icon={<Search className="h-8 w-8" strokeWidth={1.4} />}
            title={query ? 'No matching objects found' : 'Enter a keyword to search'}
            description="Try searching for merino, leather, stoneware, or cedarwood."
            actionLabel="Browse All Objects"
            actionHref="/products"
          />
        ) : (
          <div className="grid grid-cols-2 gap-6 lg:grid-cols-4">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
