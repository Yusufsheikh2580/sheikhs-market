import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/utils';

const schema = z.object({
  product_id: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  title: z.string().max(120).optional(),
  body: z.string().min(5).max(2000),
  author_name: z.string().max(80).optional(),
});

export async function POST(request: Request) {
  try {
    const json = await request.json();
    const parsed = schema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Please complete your review.' }, { status: 400 });
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json({
        review: {
          id: `rev-${Date.now()}`,
          product_id: parsed.data.product_id,
          user_id: null,
          author_name: parsed.data.author_name || 'Client',
          rating: parsed.data.rating,
          title: parsed.data.title || null,
          body: parsed.data.body,
          is_verified: false,
          created_at: new Date().toISOString(),
        },
      });
    }

    const supabase = createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Please sign in to post a review.' }, { status: 401 });
    }

    // Check verified purchase
    const { data: priorOrders } = await supabase
      .from('order_items')
      .select('id, orders!inner(user_id, payment_status)')
      .eq('product_id', parsed.data.product_id)
      .eq('orders.user_id', user.id)
      .eq('orders.payment_status', 'paid')
      .limit(1);

    const { data: review, error } = await supabase
      .from('reviews')
      .insert({
        product_id: parsed.data.product_id,
        user_id: user.id,
        author_name: parsed.data.author_name || user.email?.split('@')[0] || 'Client',
        rating: parsed.data.rating,
        title: parsed.data.title || null,
        body: parsed.data.body,
        is_verified: Boolean(priorOrders && priorOrders.length > 0),
      })
      .select('*')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ review });
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
}
