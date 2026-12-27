import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { validateCouponServer } from '@/lib/coupons';
import { isDemoCheckoutAllowed } from '@/lib/security';
import { isRazorpayConfigured, isSupabaseConfigured } from '@/lib/utils';

const validateSchema = z.object({
  code: z.string().min(1).max(64),
  subtotal: z.number().finite().min(0),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = validateSchema.safeParse({
      code: typeof body?.code === 'string' ? body.code : '',
      subtotal: Number(body?.subtotal ?? 0),
    });

    if (!parsed.success) {
      return NextResponse.json({ error: 'Enter a valid promo code and subtotal.' }, { status: 400 });
    }

    const cleanCode = parsed.data.code.trim().toUpperCase();
    const amount = parsed.data.subtotal;

    if (!isSupabaseConfigured()) {
      if (isDemoCheckoutAllowed(isRazorpayConfigured())) {
        if (cleanCode === 'WELCOME10' && amount >= 2000) {
          return NextResponse.json({ code: cleanCode, discount: Math.round(amount * 0.1) });
        }
        if (cleanCode === 'FLAT500' && amount >= 5000) {
          return NextResponse.json({ code: cleanCode, discount: 500 });
        }
        return NextResponse.json(
          { error: 'Coupon is invalid or minimum order not met.' },
          { status: 400 }
        );
      }
      return NextResponse.json(
        { error: 'Coupon validation is unavailable right now.' },
        { status: 503 }
      );
    }

    const serverSupabase = createServerSupabaseClient();
    const {
      data: { user },
    } = await serverSupabase.auth.getUser();

    const result = await validateCouponServer({
      code: cleanCode,
      subtotal: amount,
      userId: user?.id || null,
      email: user?.email || null,
    });

    if (!result.valid) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json({ code: result.code, discount: result.discount });
  } catch {
    return NextResponse.json({ error: 'Failed to validate coupon.' }, { status: 400 });
  }
}
