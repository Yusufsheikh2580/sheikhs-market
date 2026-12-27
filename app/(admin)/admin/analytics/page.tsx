import React from 'react';
import { DEFAULT_PRODUCTS } from '@/lib/defaults';
import { RevenueChart, TopProductsChart } from '@/components/admin/DashboardCharts';

export default function AdminAnalyticsPage() {
  const topProducts = [...DEFAULT_PRODUCTS]
    .sort((a, b) => b.total_sold - a.total_sold)
    .slice(0, 6)
    .map((p) => ({ name: p.title.slice(0, 20), sold: p.total_sold }));

  return (
    <div className="space-y-8">
      <div>
        <p className="label-tracked text-ink-secondary">Insights</p>
        <h1 className="mt-1 font-serif text-3xl text-ink-primary">Analytics</h1>
      </div>
      <RevenueChart />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <TopProductsChart data={topProducts} />
        <div className="card-surface rounded-lg p-6">
          <h3 className="font-serif text-xl text-ink-primary">Store Performance Summary</h3>
          <dl className="mt-6 divide-y divide-black/5 text-sm">
            {[
              ['Conversion Rate', '3.4%'],
              ['Repeat Customer Rate', '28.2%'],
              ['Cart Abandonment Rate', '61.5%'],
              ['Average Fulfillment Time', '18 hrs'],
              ['Net Promoter Score', '74'],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between py-3">
                <dt className="text-ink-secondary">{label}</dt>
                <dd className="font-medium text-ink-primary">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </div>
  );
}
