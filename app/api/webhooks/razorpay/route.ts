import { NextResponse } from 'next/server';
import { verifyRazorpayWebhookSignature } from '@/lib/razorpay';
import { createAdminSupabaseClient, isSupabaseAdminConfigured } from '@/lib/supabase/admin';
import { isSupabaseConfigured } from '@/lib/utils';

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get('x-razorpay-signature') || '';

    if (!verifyRazorpayWebhookSignature(rawBody, signature)) {
      return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 400 });
    }

    const event = JSON.parse(rawBody);
    const paymentEntity = event?.payload?.payment?.entity;
    const razorpayOrderId = paymentEntity?.order_id;
    const razorpayPaymentId = paymentEntity?.id;

    if (!isSupabaseConfigured() || !razorpayOrderId) {
      return NextResponse.json({ received: true });
    }

    if (!isSupabaseAdminConfigured()) {
      return NextResponse.json({ error: 'Server configuration error' }, { status: 503 });
    }

    const admin = createAdminSupabaseClient();

    if (event.event === 'payment.captured' || event.event === 'order.paid') {
      // Idempotent conditional update: only transition if not already paid
      const { data: order } = await admin
        .from('orders')
        .update({
          payment_status: 'paid',
          fulfillment_status: 'processing',
          razorpay_payment_id: razorpayPaymentId || null,
        })
        .eq('razorpay_order_id', razorpayOrderId)
        .neq('payment_status', 'paid')
        .select('id')
        .maybeSingle();

      if (order?.id) {
        await admin.from('order_timeline').insert({
          order_id: order.id,
          status: 'processing',
          note: `Webhook confirmed payment (${razorpayPaymentId || 'unknown'}).`,
        });
      }
    } else if (event.event === 'payment.failed') {
      await admin
        .from('orders')
        .update({ payment_status: 'failed' })
        .eq('razorpay_order_id', razorpayOrderId)
        .neq('payment_status', 'paid');
    } else if (event.event === 'refund.processed') {
      const { data: order } = await admin
        .from('orders')
        .update({ payment_status: 'refunded' })
        .eq('razorpay_order_id', razorpayOrderId)
        .neq('payment_status', 'refunded')
        .select('id')
        .maybeSingle();

      if (order?.id) {
        await admin.from('order_timeline').insert({
          order_id: order.id,
          status: 'refunded',
          note: `Webhook confirmed refund (${razorpayPaymentId || 'unknown'}).`,
        });
      }
    }

    return NextResponse.json({ received: true });
  } catch {
    return NextResponse.json({ error: 'Webhook processing error' }, { status: 500 });
  }
}
