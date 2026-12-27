import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminSupabaseClient, isSupabaseAdminConfigured } from '@/lib/supabase/admin';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { verifyRazorpayPaymentSignature } from '@/lib/razorpay';
import { isDemoCheckoutAllowed } from '@/lib/security';
import { isRazorpayConfigured, isSupabaseConfigured } from '@/lib/utils';

const verifySchema = z.object({
  orderId: z.string().min(1),
  orderNumber: z.string().min(1),
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().min(1),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const razorpayConfigured = isRazorpayConfigured();
    const supabaseConfigured = isSupabaseConfigured();

    // Never trust a client-supplied demoMode flag in production or when Razorpay is configured
    if (!razorpayConfigured) {
      if (isDemoCheckoutAllowed(razorpayConfigured)) {
        const orderNumber = typeof body?.orderNumber === 'string' ? body.orderNumber : '';
        if (!orderNumber) {
          return NextResponse.json({ error: 'Order number is required.' }, { status: 400 });
        }
        return NextResponse.json({ verified: true, orderNumber, demoMode: true });
      }
      return NextResponse.json(
        { error: 'Payment verification is unavailable because Razorpay is not configured.' },
        { status: 503 }
      );
    }

    const parsed = verifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Missing required payment verification details.' },
        { status: 400 }
      );
    }

    const {
      orderId,
      orderNumber,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = parsed.data;

    // 1. Verify HMAC-SHA256 signature FIRST
    const validSignature = verifyRazorpayPaymentSignature({
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    });

    if (!supabaseConfigured) {
      if (!validSignature) {
        return NextResponse.json({ error: 'Invalid payment signature.' }, { status: 400 });
      }
      return NextResponse.json({ verified: true, orderNumber });
    }

    if (!isSupabaseAdminConfigured()) {
      return NextResponse.json(
        { error: 'Server database configuration is incomplete.' },
        { status: 503 }
      );
    }

    const admin = createAdminSupabaseClient();
    const serverSupabase = createServerSupabaseClient();
    const {
      data: { user },
    } = await serverSupabase.auth.getUser();

    // 2. Load the authoritative order row from Supabase
    const { data: order, error: orderError } = await admin
      .from('orders')
      .select('id, order_number, user_id, payment_status, fulfillment_status, razorpay_order_id, razorpay_payment_id')
      .eq('id', orderId)
      .maybeSingle();

    if (orderError || !order) {
      return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
    }

    // 3. Verify ownership when order belongs to an authenticated user
    if (order.user_id && order.user_id !== user?.id) {
      return NextResponse.json({ error: 'Unauthorized order access.' }, { status: 403 });
    }

    // 4. Verify Razorpay order ID matches the stored order record
    if (!order.razorpay_order_id || order.razorpay_order_id !== razorpay_order_id) {
      return NextResponse.json(
        { error: 'Payment order mismatch.' },
        { status: 400 }
      );
    }

    if (!validSignature) {
      // Only mark failed if it isn't already paid (idempotent protection)
      if (order.payment_status !== 'paid') {
        await admin
          .from('orders')
          .update({ payment_status: 'failed' })
          .eq('id', order.id)
          .neq('payment_status', 'paid');
      }
      return NextResponse.json({ error: 'Invalid payment signature.' }, { status: 400 });
    }

    // 5. Idempotency: if already marked paid with same payment ID, return success immediately
    if (order.payment_status === 'paid') {
      if (order.razorpay_payment_id && order.razorpay_payment_id !== razorpay_payment_id) {
        return NextResponse.json(
          { error: 'Order is already paid with a different payment ID.' },
          { status: 409 }
        );
      }
      return NextResponse.json({ verified: true, orderNumber: order.order_number, idempotent: true });
    }

    // 6. Atomic conditional update so concurrent webhook/verify calls only transition once
    const { data: updated, error: updateError } = await admin
      .from('orders')
      .update({
        payment_status: 'paid',
        fulfillment_status: order.fulfillment_status === 'pending' ? 'processing' : order.fulfillment_status,
        razorpay_payment_id,
      })
      .eq('id', order.id)
      .neq('payment_status', 'paid')
      .select('id, order_number')
      .maybeSingle();

    if (updateError) {
      return NextResponse.json({ error: 'Failed to update order status.' }, { status: 500 });
    }

    if (updated?.id) {
      await admin.from('order_timeline').insert({
        order_id: updated.id,
        status: 'processing',
        note: `Razorpay payment verified (${razorpay_payment_id}).`,
        created_by: user?.id || null,
      });
    }

    return NextResponse.json({ verified: true, orderNumber: order.order_number });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Verification failed' },
      { status: 500 }
    );
  }
}
