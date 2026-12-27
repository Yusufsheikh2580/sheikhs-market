import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { evaluateCoupon } from '@/lib/security';
import type { Coupon } from '@/types';

export interface ValidateCouponServerResult {
  valid: boolean;
  status: number;
  code?: string;
  discount: number;
  error?: string;
}

export async function validateCouponServer(params: {
  code: string;
  subtotal: number;
  items?: { product_id: string; category_id?: string | null; line_total: number }[];
  userId?: string | null;
  email?: string | null;
}): Promise<ValidateCouponServerResult> {
  const cleanCode = String(params.code || '').trim().toUpperCase();
  if (!cleanCode) {
    return { valid: false, status: 400, discount: 0, error: 'Enter a promo code.' };
  }

  const admin = createAdminSupabaseClient();
  const { data: coupon, error } = await admin
    .from('coupons')
    .select('*')
    .ilike('code', cleanCode)
    .eq('is_active', true)
    .maybeSingle();

  if (error) {
    return { valid: false, status: 500, discount: 0, error: 'Failed to validate coupon.' };
  }
  if (!coupon) {
    return { valid: false, status: 404, discount: 0, error: 'Coupon code not found.' };
  }

  const typedCoupon = coupon as Coupon;
  let customerUsageCount = 0;

  if (
    typedCoupon.per_customer_limit !== null &&
    typedCoupon.per_customer_limit !== undefined &&
    (params.userId || params.email)
  ) {
    let usageQuery = admin
      .from('orders')
      .select('id', { count: 'exact', head: true })
      .ilike('coupon_code', typedCoupon.code)
      .neq('fulfillment_status', 'cancelled')
      .neq('payment_status', 'failed');

    if (params.userId) {
      usageQuery = usageQuery.eq('user_id', params.userId);
    } else if (params.email) {
      usageQuery = usageQuery.ilike('email', params.email.trim());
    }

    const { count } = await usageQuery;
    customerUsageCount = count || 0;
  }

  const evaluation = evaluateCoupon({
    coupon: typedCoupon,
    subtotal: params.subtotal,
    items: params.items,
    customerUsageCount,
  });

  if (!evaluation.valid) {
    return {
      valid: false,
      status: 400,
      discount: 0,
      error: evaluation.error || 'Coupon is not valid.',
    };
  }

  return {
    valid: true,
    status: 200,
    code: typedCoupon.code,
    discount: evaluation.discount,
  };
}
