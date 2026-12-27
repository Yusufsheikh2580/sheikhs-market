import React from 'react';
import Link from 'next/link';
import { DollarSign, ShoppingBag, Users, TrendingUp, AlertTriangle } from 'lucide-react';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { formatCurrency, formatDate, isSupabaseConfigured } from '@/lib/utils';
import { DEFAULT_PRODUCTS } from '@/lib/defaults';
import { StatCard } from '@/components/admin/StatCard';
import { RevenueChart, TopProductsChart } from '@/components/admin/DashboardCharts';
import { Badge, getOrderStatusTone } from '@/components/ui/Badge';
import type { Order, Product } from '@/types';

export default async function AdminDashboardPage() {
  let totalRevenue = 1357000;
  let totalOrders = 204;
  let totalCustomers = 148;
  let recentOrders: Order[] = [];
  let products: Product[] = DEFAULT_PRODUCTS;

  if (isSupabaseConfigured()) {
    const supabase = createServerSupabaseClient();
    const [{ data: ordersData }, { count: customersCount }, { data: productsData }] =
      await Promise.all([
        supabase.from('orders').select('*').order('created_at', { ascending: false }).limit(50),
        supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'customer'),
        supabase.from('products').select('*, category:categories(*), images:product_images(*)'),
      ]);

    const orders = (ordersData || []) as Order[];
    recentOrders = orders.slice(0, 10);
    totalOrders = orders.length;
    totalRevenue = orders.reduce((s, o) => s + Number(o.total || 0), 0);
    totalCustomers = customersCount || 0;
    if (productsData && productsData.length > 0) products = productsData as Product[];
  }

  const avgOrderValue = totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0;
  const lowStock = products.filter((p) => p.track_inventory && p.stock_quantity < 10);
  const topProducts = [...products]
    .sort((a, b) => (b.total_sold || 0) - (a.total_sold || 0))
    .slice(0, 5)
    .map((p) => ({ name: p.title.slice(0, 18), sold: p.total_sold || 0 }));

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label-tracked text-ink-secondary">Overview</p>
          <h1 className="mt-1 font-serif text-3xl text-ink-primary">Dashboard</h1>
        </div>
        {!isSupabaseConfigured() && (
          <span className="rounded-md border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-800">
            Preview mode — connect Supabase in .env.local for live metrics
          </span>
        )}
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Revenue"
          value={Math.round(totalRevenue)}
          prefix="₹"
          change={14.2}
          icon={<DollarSign className="h-4 w-4" />}
        />
        <StatCard
          label="Total Orders"
          value={totalOrders}
          change={8.6}
          icon={<ShoppingBag className="h-4 w-4" />}
        />
        <StatCard
          label="Total Customers"
          value={totalCustomers}
          change={11.4}
          icon={<Users className="h-4 w-4" />}
        />
        <StatCard
          label="Avg Order Value"
          value={avgOrderValue}
          prefix="₹"
          change={4.9}
          icon={<TrendingUp className="h-4 w-4" />}
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <RevenueChart />
        </div>
        <TopProductsChart data={topProducts} />
      </div>

      {/* Recent Orders + Low Stock */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="card-surface rounded-lg p-6 xl:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-serif text-xl text-ink-primary">Recent Orders</h2>
            <Link href="/admin/orders" className="text-xs font-medium text-accent hover:underline">
              Manage all
            </Link>
          </div>
          {recentOrders.length === 0 ? (
            <p className="py-8 text-sm text-ink-secondary">
              No orders recorded yet. New Razorpay orders will appear here automatically.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-subtle text-[11px] uppercase tracking-[0.08em] text-ink-secondary">
                  <tr>
                    <th className="py-3 pr-4">Order</th>
                    <th className="py-3 pr-4">Customer</th>
                    <th className="py-3 pr-4">Date</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/5">
                  {recentOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-bg-admin/60">
                      <td className="py-3 pr-4 font-medium">
                        <Link href="/admin/orders" className="text-accent hover:underline">
                          {order.order_number}
                        </Link>
                      </td>
                      <td className="py-3 pr-4 text-ink-secondary">{order.email}</td>
                      <td className="py-3 pr-4 text-ink-secondary">{formatDate(order.created_at)}</td>
                      <td className="py-3 pr-4">
                        <Badge tone={getOrderStatusTone(order.fulfillment_status)}>
                          {order.fulfillment_status}
                        </Badge>
                      </td>
                      <td className="py-3 text-right font-medium">
                        {formatCurrency(Number(order.total))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card-surface rounded-lg p-6">
          <div className="mb-4 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            <h2 className="font-serif text-xl text-ink-primary">Low Stock Alerts</h2>
          </div>
          {lowStock.length === 0 ? (
            <p className="py-6 text-sm text-ink-secondary">All inventory levels are healthy.</p>
          ) : (
            <ul className="divide-y divide-black/5">
              {lowStock.map((p) => (
                <li key={p.id} className="flex items-center justify-between py-3 text-sm">
                  <div className="min-w-0 pr-3">
                    <p className="truncate font-medium text-ink-primary">{p.title}</p>
                    <p className="text-xs text-ink-secondary">{p.sku}</p>
                  </div>
                  <Badge tone={p.stock_quantity === 0 ? 'danger' : 'warning'}>
                    {p.stock_quantity} left
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
