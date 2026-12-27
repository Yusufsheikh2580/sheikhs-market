'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Package, MapPin, Heart, ArrowRight } from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import { useWishlist } from '@/components/providers/WishlistProvider';
import { useSiteSettings } from '@/components/providers/SiteSettingsProvider';
import { createClient } from '@/lib/supabase/client';
import { formatCurrency, formatDate, isSupabaseConfigured } from '@/lib/utils';
import { Badge, getOrderStatusTone } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import type { Order } from '@/types';

export default function AccountOverviewPage() {
  const { user, profile, loading } = useAuth();
  const { wishlistIds } = useWishlist();
  const settings = useSiteSettings();
  const [orders, setOrders] = useState<Order[]>([]);
  const [addressCount, setAddressCount] = useState(0);

  useEffect(() => {
    if (!user || !isSupabaseConfigured()) return;
    const supabase = createClient();
    supabase
      .from('orders')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(5)
      .then(({ data }) => setOrders((data || []) as Order[]));
    supabase
      .from('addresses')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .then(({ count }) => setAddressCount(count || 0));
  }, [user]);

  if (!loading && !user) {
    return (
      <div className="card-surface p-10 text-center">
        <h1 className="font-serif text-3xl text-ink-primary">Sign in to your account</h1>
        <p className="mt-2 text-sm text-ink-secondary">
          Track orders, manage saved addresses, and view your personal wishlist.
        </p>
        <Link href="/account/auth" className="mt-6 inline-block">
          <Button variant="primary" size="lg">
            Sign In / Create Account
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <p className="label-tracked text-ink-secondary">Dashboard</p>
        <h1 className="mt-1 font-serif text-3xl text-ink-primary">
          Welcome, {profile?.full_name || user?.email?.split('@')[0] || 'Client'}
        </h1>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
        <Link href="/account/orders" className="card-surface p-6 hover:border-strong transition-colors">
          <Package className="h-5 w-5 text-accent" strokeWidth={1.6} />
          <p className="mt-4 font-serif text-3xl text-ink-primary">{orders.length}</p>
          <p className="text-xs uppercase tracking-[0.08em] text-ink-secondary">Recent Orders</p>
        </Link>
        <Link href="/account/addresses" className="card-surface p-6 hover:border-strong transition-colors">
          <MapPin className="h-5 w-5 text-accent" strokeWidth={1.6} />
          <p className="mt-4 font-serif text-3xl text-ink-primary">{addressCount}</p>
          <p className="text-xs uppercase tracking-[0.08em] text-ink-secondary">Saved Addresses</p>
        </Link>
        <Link href="/account/wishlist" className="card-surface p-6 hover:border-strong transition-colors">
          <Heart className="h-5 w-5 text-accent" strokeWidth={1.6} />
          <p className="mt-4 font-serif text-3xl text-ink-primary">{wishlistIds.length}</p>
          <p className="text-xs uppercase tracking-[0.08em] text-ink-secondary">Wishlist Items</p>
        </Link>
      </div>

      <div className="card-surface p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-serif text-xl text-ink-primary">Recent Orders</h2>
          <Link
            href="/account/orders"
            className="inline-flex items-center gap-1 text-xs uppercase tracking-[0.08em] text-accent hover:underline"
          >
            View All <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        {orders.length === 0 ? (
          <p className="py-6 text-sm text-ink-secondary">You have not placed any orders yet.</p>
        ) : (
          <div className="divide-y divide-black/5">
            {orders.map((order) => (
              <div key={order.id} className="flex flex-wrap items-center justify-between gap-4 py-4">
                <div>
                  <p className="text-sm font-medium text-ink-primary">{order.order_number}</p>
                  <p className="text-xs text-ink-secondary">{formatDate(order.created_at)}</p>
                </div>
                <Badge tone={getOrderStatusTone(order.fulfillment_status)}>
                  {order.fulfillment_status}
                </Badge>
                <span className="text-sm font-medium text-ink-primary">
                  {formatCurrency(
                    Number(order.total),
                    settings.currency_symbol,
                    settings.currency_code
                  )}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
