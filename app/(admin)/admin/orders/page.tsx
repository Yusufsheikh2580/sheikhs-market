'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, Search, Printer } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { formatCurrency, formatDate, isSupabaseConfigured } from '@/lib/utils';
import { useToast } from '@/components/providers/ToastProvider';
import { Button } from '@/components/ui/Button';
import { Badge, getOrderStatusTone } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { FloatingInput } from '@/components/ui/Input';
import type { FulfillmentStatus, Order } from '@/types';

const STATUS_OPTIONS: FulfillmentStatus[] = [
  'pending',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
];

export default function AdminOrdersPage() {
  const { showToast } = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [trackingNumber, setTrackingNumber] = useState('');
  const [trackingCarrier, setTrackingCarrier] = useState('');

  const loadOrders = useCallback(async () => {
    if (!isSupabaseConfigured()) {
      setOrders([]);
      return;
    }
    const supabase = createClient();
    const { data } = await supabase
      .from('orders')
      .select('*, items:order_items(*)')
      .order('created_at', { ascending: false });
    setOrders((data || []) as Order[]);
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      if (statusFilter && o.fulfillment_status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          o.order_number.toLowerCase().includes(q) ||
          o.email.toLowerCase().includes(q) ||
          (o.shipping_address?.full_name || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [orders, search, statusFilter]);

  const updateOrderStatus = async (order: Order, nextStatus: FulfillmentStatus) => {
    if (!isSupabaseConfigured()) return;
    const supabase = createClient();
    const { error } = await supabase
      .from('orders')
      .update({ fulfillment_status: nextStatus })
      .eq('id', order.id);

    if (!error) {
      await supabase.from('order_timeline').insert({
        order_id: order.id,
        status: nextStatus,
        note: `Status changed to ${nextStatus}`,
      });
      showToast(`Order ${order.order_number} marked ${nextStatus}`, 'success');
      loadOrders();
      if (selectedOrder?.id === order.id) {
        setSelectedOrder({ ...order, fulfillment_status: nextStatus });
      }
    }
  };

  const saveTracking = async () => {
    if (!selectedOrder || !isSupabaseConfigured()) return;
    const supabase = createClient();
    await supabase
      .from('orders')
      .update({
        tracking_number: trackingNumber,
        tracking_carrier: trackingCarrier,
      })
      .eq('id', selectedOrder.id);
    showToast('Tracking details updated', 'success');
    loadOrders();
  };

  const exportCsv = () => {
    const header = 'Order Number,Date,Customer,Email,Payment,Fulfillment,Total\n';
    const rows = filtered
      .map(
        (o) =>
          `${o.order_number},${o.created_at},"${o.shipping_address?.full_name || ''}",${o.email},${o.payment_status},${o.fulfillment_status},${o.total}`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `orders-export-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label-tracked text-ink-secondary">Fulfillment</p>
          <h1 className="mt-1 font-serif text-3xl text-ink-primary">Orders</h1>
        </div>
        <Button variant="outline" size="md" onClick={exportCsv}>
          <Download className="h-4 w-4" /> Export CSV
        </Button>
      </div>

      <div className="card-surface flex flex-wrap items-center gap-4 rounded-lg p-4">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-secondary" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Order #, customer name, or email..."
            className="h-10 w-full rounded-md border border-strong bg-white pl-9 pr-3 text-sm focus:border-accent focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 rounded-md border border-strong bg-white px-3 text-xs uppercase tracking-[0.06em]"
        >
          <option value="">All Statuses</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      <div className="card-surface overflow-hidden rounded-lg">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-subtle bg-bg-admin text-[11px] uppercase tracking-[0.08em] text-ink-secondary">
              <tr>
                <th className="px-4 py-3">Order #</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Fulfillment</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-ink-secondary">
                    No orders found.
                  </td>
                </tr>
              ) : (
                filtered.map((o) => (
                  <tr key={o.id} className="hover:bg-bg-admin/50">
                    <td className="px-4 py-3 font-medium text-ink-primary">{o.order_number}</td>
                    <td className="px-4 py-3 text-ink-secondary">{formatDate(o.created_at)}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-ink-primary">
                        {o.shipping_address?.full_name || 'Guest'}
                      </p>
                      <p className="text-xs text-ink-secondary">{o.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={getOrderStatusTone(o.payment_status)}>{o.payment_status}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={o.fulfillment_status}
                        onChange={(e) => updateOrderStatus(o, e.target.value as FulfillmentStatus)}
                        className="rounded border border-subtle bg-white px-2 py-1 text-xs capitalize"
                      >
                        {STATUS_OPTIONS.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-right font-medium">
                      {formatCurrency(Number(o.total))}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedOrder(o);
                          setTrackingNumber(o.tracking_number || '');
                          setTrackingCarrier(o.tracking_carrier || '');
                        }}
                        className="cursor-pointer text-xs font-medium text-accent hover:underline"
                      >
                        Details
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={selectedOrder ? `Order ${selectedOrder.order_number}` : ''}
        size="lg"
      >
        {selectedOrder && (
          <div className="space-y-6 text-sm">
            <div className="flex justify-end no-print">
              <Button variant="outline" size="sm" onClick={() => window.print()}>
                <Printer className="h-4 w-4" /> Print Packing Slip
              </Button>
            </div>
            <div className="grid grid-cols-1 gap-4 rounded-md bg-bg-admin p-4 sm:grid-cols-2">
              <div>
                <p className="label-tracked text-ink-secondary">Customer</p>
                <p className="mt-1 font-medium">{selectedOrder.shipping_address?.full_name}</p>
                <p className="text-ink-secondary">{selectedOrder.email}</p>
                <p className="text-ink-secondary">{selectedOrder.shipping_address?.phone}</p>
              </div>
              <div>
                <p className="label-tracked text-ink-secondary">Shipping Address</p>
                <p className="mt-1 text-ink-secondary">
                  {selectedOrder.shipping_address?.address_line1},{' '}
                  {selectedOrder.shipping_address?.city},{' '}
                  {selectedOrder.shipping_address?.state} {selectedOrder.shipping_address?.zip}
                </p>
                <p className="mt-2 text-xs text-ink-secondary">
                  Razorpay Payment ID: {selectedOrder.razorpay_payment_id || 'Pending'}
                </p>
              </div>
            </div>

            <div className="divide-y divide-black/5 border-y border-subtle">
              {(selectedOrder.items || []).map((item) => (
                <div key={item.id} className="flex justify-between py-3">
                  <span>
                    {item.title} × {item.quantity}
                  </span>
                  <span className="font-medium">{formatCurrency(Number(item.line_total))}</span>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 no-print">
              <FloatingInput
                label="Tracking Carrier"
                value={trackingCarrier}
                onChange={(e) => setTrackingCarrier(e.target.value)}
              />
              <FloatingInput
                label="Tracking Number"
                value={trackingNumber}
                onChange={(e) => setTrackingNumber(e.target.value)}
              />
            </div>
            <Button variant="primary" size="sm" onClick={saveTracking} className="no-print">
              Save Tracking Info
            </Button>
          </div>
        )}
      </Modal>
    </div>
  );
}
