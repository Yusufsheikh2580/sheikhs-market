
'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { createClient } from '@/lib/supabase/client';
import { isSupabaseConfigured } from '@/lib/utils';
import { useAuth } from './AuthProvider';
import { useToast } from './ToastProvider';

interface WishlistContextValue {
  wishlistIds: string[];
  isWishlisted: (productId: string) => boolean;
  toggleWishlist: (productId: string, title?: string) => Promise<void>;
}

const STORAGE_KEY = "sheikhs_market_wishlist_v1";

const WishlistContext = createContext<WishlistContextValue | null>(null);

export function WishlistProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [wishlistIds, setWishlistIds] = useState<string[]>([]);

  useEffect(() => {
    if (user && isSupabaseConfigured()) {
      const supabase = createClient();

      supabase
        .from('wishlist')
        .select('product_id')
        .eq('user_id', user.id)
        .then(({ data }) => {
          if (data) {
            setWishlistIds(data.map((row) => row.product_id));
          }
        });
    } else {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);

        if (raw) {
          const parsed = JSON.parse(raw);

          if (Array.isArray(parsed)) {
            setWishlistIds(parsed);
          }
        }
      } catch {
        // Ignore corrupted local storage
      }
    }
  }, [user]);

  const isWishlisted = useCallback(
    (productId: string) => wishlistIds.includes(productId),
    [wishlistIds]
  );

  const toggleWishlist = useCallback(
    async (productId: string, title?: string) => {
      const exists = wishlistIds.includes(productId);

      const next = exists
        ? wishlistIds.filter((id) => id !== productId)
        : [...wishlistIds, productId];

      setWishlistIds(next);

      if (user && isSupabaseConfigured()) {
        const supabase = createClient();

        if (exists) {
          await supabase
            .from('wishlist')
            .delete()
            .eq('user_id', user.id)
            .eq('product_id', productId);
        } else {
          await supabase
            .from('wishlist')
            .insert({
              user_id: user.id,
              product_id: productId,
            });
        }
      } else {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage errors
        }
      }

      showToast(
        exists ? 'Removed from wishlist' : 'Saved to wishlist',
        'info',
        title
      );
    },
    [wishlistIds, user, showToast]
  );

  return (
    <WishlistContext.Provider
      value={{
        wishlistIds,
        isWishlisted,
        toggleWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);

  if (!ctx) {
    throw new Error(
      'useWishlist must be used within WishlistProvider'
    );
  }

  return ctx;
}
