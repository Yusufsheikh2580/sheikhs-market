
'use client';

import React, { useEffect, useState } from 'react';
import { Heart, Sparkles } from 'lucide-react';

import { useWishlist } from '@/components/providers/WishlistProvider';
import { createClient } from '@/lib/supabase/client';
import { isSupabaseConfigured } from '@/lib/utils';
import { DEFAULT_PRODUCTS } from '@/lib/defaults';
import { ProductCard } from '@/components/storefront/ProductCard';
import { EmptyState } from '@/components/ui/EmptyState';
import type { Product } from '@/types';

export default function WishlistPage() {
  const { wishlistIds } = useWishlist();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;

    const loadProducts = async () => {
      if (wishlistIds.length === 0) {
        setProducts([]);
        setLoading(false);
        return;
      }

      setLoading(true);

      if (!isSupabaseConfigured()) {
        if (active) {
          setProducts(
            DEFAULT_PRODUCTS.filter((p) => wishlistIds.includes(p.id))
          );
          setLoading(false);
        }
        return;
      }

      const supabase = createClient();

      const { data, error } = await supabase
        .from('products')
        .select('*, category:categories(*), images:product_images(*)')
        .in('id', wishlistIds);

      if (active) {
        setProducts(error ? [] : (data || []) as Product[]);
        setLoading(false);
      }
    };

    loadProducts();

    return () => {
      active = false;
    };
  }, [wishlistIds]);

  return (
    <div className="space-y-8">
      <div className="border-b border-[#C6AD87]/20 pb-6">
        <p className="label-tracked text-accent">
          Sheikh&apos;s Market / YOUR COLLECTION
        </p>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-serif text-3xl text-ink-primary sm:text-4xl">
            Wishlist
          </h1>

          {products.length > 0 && (
            <span className="flex items-center gap-2 text-xs uppercase tracking-[0.12em] text-ink-secondary">
              <Heart className="h-4 w-4 text-accent" />
              {products.length} Saved {products.length === 1 ? 'Piece' : 'Pieces'}
            </span>
          )}
        </div>

        <p className="mt-2 text-sm text-ink-secondary">
          A collection of pieces you love, saved in one place.
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 gap-5 lg:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="skeleton-shimmer aspect-[3/4] rounded-sm"
            />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="card-surface px-4 py-10 sm:py-14">
          <EmptyState
            icon={<Heart className="h-8 w-8" strokeWidth={1.4} />}
            title="Your wishlist is empty"
            description="Tap the heart icon on any object to keep track of pieces you love."
            actionLabel="Explore Collection"
            actionHref="/products"
          />
        </div>
      ) : (
        <>
          <div className="flex items-center gap-2 text-xs text-ink-secondary">
            <Sparkles className="h-4 w-4 text-accent" />
            Your personally selected collection
          </div>

          <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
