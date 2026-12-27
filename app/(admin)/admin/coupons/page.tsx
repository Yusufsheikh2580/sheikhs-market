'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { isSupabaseConfigured } from '@/lib/utils';
import { useToast } from '@/components/providers/ToastProvider';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { FloatingInput } from '@/components/ui/Input';
import type { Coupon, CouponType } from '@/types';

export default function AdminCouponsPage() {
  const { showToast } = useToast();
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    code: '',
    type: 'percentage' as CouponType,
    value: '10',
    min_order_amount: '0',
    usage_limit: '100',
  });

  const load = useCallback(async () => {
    if (!isSupabaseConfigured()) return;
    const supabase = createClient();
    const { data } = await supabase
      .from('coupons')
      .select('*')
      .order('created_at', { ascending: false });
    setCoupons((data || []) as Coupon[]);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSupabaseConfigured()) {
      showToast('Connect Supabase to create coupons.', 'info');
      setModalOpen(false);
      return;
    }
    const supabase = createClient();
    const { error } = await supabase.from('coupons').insert({
      code: form.code.trim().toUpperCase(),
      type: form.type,
      value: Number(form.value),
      min_order_amount: Number(form.min_order_amount || 0),
      usage_limit: form.usage_limit ? Number(form.usage_limit) : null,
      is_active: true,
    });
    if (error) {
      showToast(error.message, 'error');
    } else {
      showToast('Coupon created', 'success');
      setModalOpen(false);
      setForm({ code: '', type: 'percentage', value: '10', min_order_amount: '0', usage_limit: '100' });
      load();
    }
  };

  const handleDelete = async (id: string) => {
    if (!isSupabaseConfigured()) return;
    const supabase = createClient();
    await supabase.from('coupons').delete().eq('id', id);
    showToast('Coupon deleted', 'success');
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <p className="label-tracked text-ink-secondary">Promotions</p>
          <h1 className="mt-1 font-serif text-3xl text-ink-primary">Coupons</h1>
        </div>
        <Button variant="primary" size="md" onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" /> Create Coupon
        </Button>
      </div>

      <div className="card-surface overflow-hidden rounded-lg">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-subtle bg-bg-admin text-[11px] uppercase tracking-[0.08em] text-ink-secondary">
            <tr>
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Discount</th>
              <th className="px-4 py-3">Min Order</th>
              <th className="px-4 py-3">Usage</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/5">
            {coupons.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center text-ink-secondary">
                  No coupons created yet.
                </td>
              </tr>
            ) : (
              coupons.map((c) => (
                <tr key={c.id} className="hover:bg-bg-admin/50">
                  <td className="px-4 py-3 font-mono font-semibold text-ink-primary">{c.code}</td>
                  <td className="px-4 py-3">
                    {c.type === 'percentage' ? `${c.value}%` : `₹${c.value}`}
                  </td>
                  <td className="px-4 py-3 text-ink-secondary">₹{c.min_order_amount}</td>
                  <td className="px-4 py-3 text-ink-secondary">
                    {c.times_used} / {c.usage_limit ?? '∞'}
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={c.is_active ? 'success' : 'neutral'}>
                      {c.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleDelete(c.id)}
                      className="cursor-pointer rounded p-1.5 text-ink-secondary hover:bg-red-50 hover:text-sale"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Coupon">
        <form onSubmit={handleCreate} className="space-y-4">
          <FloatingInput
            label="Coupon Code (e.g. WELCOME10)"
            required
            value={form.code}
            onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
          />
          <select
            value={form.type}
            onChange={(e) => setForm({ ...form, type: e.target.value as CouponType })}
            className="h-12 w-full rounded-md border border-strong bg-white px-4 text-sm"
          >
            <option value="percentage">Percentage (%)</option>
            <option value="fixed">Fixed Amount (₹)</option>
          </select>
          <FloatingInput
            label="Value"
            type="number"
            required
            value={form.value}
            onChange={(e) => setForm({ ...form, value: e.target.value })}
          />
          <FloatingInput
            label="Minimum Order Amount"
            type="number"
            value={form.min_order_amount}
            onChange={(e) => setForm({ ...form, min_order_amount: e.target.value })}
          />
          <FloatingInput
            label="Usage Limit"
            type="number"
            value={form.usage_limit}
            onChange={(e) => setForm({ ...form, usage_limit: e.target.value })}
          />
          <Button type="submit" variant="primary" fullWidth>
            Create Coupon
          </Button>
        </form>
      </Modal>
    </div>
  );
}
