import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/utils';
import { sanitizeSearchQuery } from '@/lib/security';
import { DEFAULT_PRODUCTS } from '@/lib/defaults';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = sanitizeSearchQuery(searchParams.get('q'));
  if (!q) return NextResponse.json({ products: [] });

  if (!isSupabaseConfigured()) {
    const lower = q.toLowerCase();
    const matched = DEFAULT_PRODUCTS.filter(
      (p) =>
        p.title.toLowerCase().includes(lower) ||
        (p.short_description || '').toLowerCase().includes(lower) ||
        p.tags.some((t) => t.toLowerCase().includes(lower))
    );
    return NextResponse.json({ products: matched });
  }

  try {
    const supabase = createServerSupabaseClient();
    const { data, error } = await supabase
      .from('products')
      .select('*, category:categories(*), images:product_images(*)')
      .eq('status', 'active')
      .or(`title.ilike.%${q}%,short_description.ilike.%${q}%,description.ilike.%${q}%`)
      .limit(20);

    if (error) return NextResponse.json({ products: [] });
    return NextResponse.json({ products: data || [] });
  } catch {
    return NextResponse.json({ products: [] });
  }
}
