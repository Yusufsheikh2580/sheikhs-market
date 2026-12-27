
'use client';

import React, { useEffect, useState } from 'react';
import { Package, Truck, CalendarDays, ShoppingBag } from 'lucide-react';

import { useAuth } from '@/components/providers/AuthProvider';
import { useSiteSettings } from '@/components/providers/SiteSettingsProvider';
import { createClient } from '@/lib/supabase/client';
import { formatCurrency, formatDate, isSupabaseConfigured } from '@/lib/utils';
import { Badge, getOrderStatusTone } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import type { Order } from '@/types';

export default function OrdersPage() {
  const { user } = useAuth();
  const settings = useSiteSettings();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || !isSupabaseConfigured()) {
      setLoading(false);
      return;
    }

    const supabase = createClient();

    supabase
      .from('orders')
      .select('*, items:order_items(*)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        setOrders((data || []) as Order[]);
        setLoading(false);
      });
  }, [user]);

  return (
    <div className="space-y-8">
      <div className="border-b border-[#C6AD87]/20 pb-6">
        <p className="label-tracked text-accent">
          Sheikh&apos;s Market / PURCHASE HISTORY
        </p>

        <h1 className="mt-3 font-serif text-3xl text-ink-primary sm:text-4xl">
          Your Orders
        </h1>

        <p className="mt-2 text-sm text-ink-secondary">
          View your purchases and keep track of their delivery progress.
        </p>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="skeleton-shimmer h-36 rounded-md"
            />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <EmptyState
          icon={<Package className="h-8 w-8" strokeWidth={1.4} />}
          title="No orders yet"
          description="Once you place an order, you can track fulfillment and delivery status here."
          actionLabel="Explore Collection"
          actionHref="/products"
        />
      ) : (
        <div className="space-y-5">
          {orders.map((order) => (
            <article
              key={order.id}
              className="card-surface overflow-hidden transition-colors duration-300 hover:border-[#C6AD87]/40"
            >
              <div className="flex flex-col gap-5 p-5 sm:p-6">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.16em] text-accent">
                      Order Number
                    </p>

                    <h2 className="mt-2 font-serif text-xl text-ink-primary">
                      {order.order_number}
                    </h2>

                    <p className="mt-2 flex items-center gap-2 text-xs text-ink-secondary">
                      <CalendarDays className="h-3.5 w-3.5 text-accent" />
                      {formatDate(order.created_at)}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Badge tone={getOrderStatusTone(order.payment_status)}>
                      {order.payment_status}
                    </Badge>

                    <Badge tone={getOrderStatusTone(order.fulfillment_status)}>
                      {order.fulfillment_status}
                    </Badge>
                  </div>
                </div>

                <div className="border-t border-white/10" />

                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.12em] text-ink-secondary">
                      Order Total
                    </p>

                    <p className="mt-1 font-serif text-2xl text-ink-primary">
                      {formatCurrency(
                        Number(order.total),
                        settings.currency_symbol,
                        settings.currency_code
                      )}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-ink-secondary">
                    <ShoppingBag className="h-4 w-4 text-accent" />
                    {(order.items || []).length} product(s)
                  </div>
                </div>

                {order.tracking_number && (
                  <div className="rounded-sm border border-[#C6AD87]/20 bg-[#202020] p-4">
                    <div className="flex items-center gap-2 text-xs uppercase tracking-[0.1em] text-accent">
                      <Truck className="h-4 w-4" />
                      Shipment Tracking
                    </div>

                    <p className="mt-2 break-all text-sm text-ink-primary">
                      {order.tracking_carrier || 'Carrier'} — {order.tracking_number}
                    </p>
                  </div>
                )}

                <div>
                  <p className="mb-3 text-[10px] uppercase tracking-[0.14em] text-ink-secondary">
                    Order Items
                  </p>

                  <div className="space-y-3">
                    {(order.items || []).map((item) => (
                      <div
                        key={item.id}
                        className="flex items-start justify-between gap-4 text-sm"
                      >
                        <span className="text-ink-secondary">
                          {item.title}
                          <span className="ml-2 text-accent">
                            × {item.quantity}
                          </span>
                        </span>

                        <span className="shrink-0 text-ink-primary">
                          {formatCurrency(
                            Number(item.line_total),
                            settings.currency_symbol,
                            settings.currency_code
                          )}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
