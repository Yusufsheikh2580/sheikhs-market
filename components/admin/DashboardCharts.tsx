'use client';

import React, { useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
} from 'recharts';

const SERIES_MAP = {
  '7d': [
    { label: 'Mon', revenue: 42000, orders: 6 },
    { label: 'Tue', revenue: 58000, orders: 9 },
    { label: 'Wed', revenue: 39000, orders: 5 },
    { label: 'Thu', revenue: 74000, orders: 12 },
    { label: 'Fri', revenue: 96000, orders: 15 },
    { label: 'Sat', revenue: 112000, orders: 18 },
    { label: 'Sun', revenue: 88000, orders: 13 },
  ],
  '30d': [
    { label: 'Wk 1', revenue: 285000, orders: 42 },
    { label: 'Wk 2', revenue: 342000, orders: 51 },
    { label: 'Wk 3', revenue: 318000, orders: 47 },
    { label: 'Wk 4', revenue: 412000, orders: 64 },
  ],
  '90d': [
    { label: 'Oct', revenue: 980000, orders: 142 },
    { label: 'Nov', revenue: 1240000, orders: 185 },
    { label: 'Dec', revenue: 1480000, orders: 218 },
  ],
  '1y': [
    { label: 'Q1', revenue: 2450000, orders: 360 },
    { label: 'Q2', revenue: 2890000, orders: 412 },
    { label: 'Q3', revenue: 3210000, orders: 468 },
    { label: 'Q4', revenue: 3940000, orders: 560 },
  ],
};

export function RevenueChart({
  data,
}: {
  data?: { label: string; revenue: number; orders?: number }[];
}) {
  const [range, setRange] = useState<'7d' | '30d' | '90d' | '1y'>('30d');
  const chartData = data && data.length > 0 ? data : SERIES_MAP[range];

  return (
    <div className="card-surface rounded-lg p-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-serif text-xl text-ink-primary">Revenue Overview</h3>
          <p className="text-xs text-ink-secondary">Gross order volume over time</p>
        </div>
        <div className="flex items-center rounded-md border border-subtle bg-bg-admin p-1">
          {(['7d', '30d', '90d', '1y'] as const).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setRange(key)}
              className={`cursor-pointer rounded px-2.5 py-1 text-xs font-medium uppercase transition-colors ${
                range === key
                  ? 'bg-white text-ink-primary shadow-sm'
                  : 'text-ink-secondary hover:text-ink-primary'
              }`}
            >
              {key}
            </button>
          ))}
        </div>
      </div>

      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData}>
            <defs>
              <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#2563EB" stopOpacity={0.2} />
                <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#6B6B6B' }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 12, fill: '#6B6B6B' }} axisLine={false} tickLine={false} />
            <Tooltip
              contentStyle={{
                borderRadius: '8px',
                border: '1px solid rgba(0,0,0,0.08)',
                boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
              }}
            />
            <Area
              type="monotone"
              dataKey="revenue"
              stroke="#2563EB"
              strokeWidth={2}
              fill="url(#revGrad)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function TopProductsChart({
  data,
}: {
  data: { name: string; sold: number }[];
}) {
  return (
    <div className="card-surface rounded-lg p-6">
      <h3 className="font-serif text-xl text-ink-primary">Top Selling Products</h3>
      <p className="mb-6 text-xs text-ink-secondary">Units sold (all time)</p>
      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ left: 10, right: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" horizontal={false} />
            <XAxis type="number" tick={{ fontSize: 12, fill: '#6B6B6B' }} axisLine={false} tickLine={false} />
            <YAxis
              type="category"
              dataKey="name"
              width={130}
              tick={{ fontSize: 11, fill: '#1A1A1A' }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip />
            <Bar dataKey="sold" fill="#1A1A1A" radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
