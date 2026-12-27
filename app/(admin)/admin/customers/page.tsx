'use client';

import React, { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { formatDate, isSupabaseConfigured } from '@/lib/utils';
import { Badge } from '@/components/ui/Badge';
import type { Profile } from '@/types';

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<Profile[]>([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const supabase = createClient();
    supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false })
      .then(({ data }) => setCustomers((data || []) as Profile[]));
  }, []);

  const filtered = customers.filter(
    (c) =>
      (c.full_name || '').toLowerCase().includes(search.toLowerCase()) ||
      c.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div>
        <p className="label-tracked text-ink-secondary">Audience</p>
        <h1 className="mt-1 font-serif text-3xl text-ink-primary">Customers</h1>
      </div>

      <div className="card-surface rounded-lg p-4">
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-secondary" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customers..."
            className="h-10 w-full rounded-md border border-strong bg-white pl-9 pr-3 text-sm focus:border-accent focus:outline-none"
          />
        </div>
      </div>

      <div className="card-surface overflow-hidden rounded-lg">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-subtle bg-bg-admin text-[11px] uppercase tracking-[0.08em] text-ink-secondary">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Joined</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/5">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-12 text-center text-ink-secondary">
                  No customers found yet.
                </td>
              </tr>
            ) : (
              filtered.map((c) => (
                <tr key={c.id} className="hover:bg-bg-admin/50">
                  <td className="px-4 py-3 font-medium text-ink-primary">
                    {c.full_name || '—'}
                  </td>
                  <td className="px-4 py-3 text-ink-secondary">{c.email}</td>
                  <td className="px-4 py-3">
                    <Badge tone={c.role === 'admin' ? 'accent' : 'neutral'}>{c.role}</Badge>
                  </td>
                  <td className="px-4 py-3 text-ink-secondary">{formatDate(c.created_at)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
