import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminSupabaseClient, isSupabaseAdminConfigured } from '@/lib/supabase/admin';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { getRazorpayClient } from '@/lib/razorpay';
import { validateCouponServer } from '@/lib/coupons';
import { isDemoCheckoutAllowed, roundCurrency } from '@/lib/security';
import { DEFAULT_PRODUCTS, DEFAULT_SHIPPING_METHODS, DEFAULT_SITE_SETTINGS } from '@/lib/defaults';
import { getEffectivePrice, isRazorpayConfigured, isSupabaseConfigured } from '@/lib/utils';
import type { Product, ProductVariant, ShippingMethod, SiteSettings } from '@/types';

const orderSchema = z.object({
  email: z.string().email(),
  shipping_address: z.object({
    full_name: z.string().min(2).max(120),
    phone: z.string().min(6).max(24),
    address_line1: z.string().min(4).max(200),
    address_line2: z.string().max(200).optional(),
    city: z.string().min(2).max(100),
    state: z.string().min(2).max(100),
    zip: z.string().min(4).max(20),
    country: z.string().min(2).max(80),
  }),
  shipping_method_id: z.string().min(1).optional(),
  shipping_method: z.string().min(1).max(120).optional(),
  coupon_code: z.string().max(64).nullable().optional(),
  items: z
    .array(
      z.object({
        product_id: z.string().min(1),
        variant_id: z.string().nullable().optional(),
        quantity: z.number().int().positive().max(100),
      })
    )
    .min(1)
    .max(50),
});

interface VerifiedLineItem {
  product_id: string | null;
  raw_product_id: string;
  category_id: string | null;
  variant_id: string | null;
  title: string;
  image_url: string | null;
  variant_info: ProductVariant['option_values'] | null;
  quantity: number;
  unit_price: number;
  line_total: number;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = orderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Please verify your shipping details and bag items.' },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const razorpayConfigured = isRazorpayConfigured();
    const supabaseConfigured = isSupabaseConfigured();
    const demoAllowed = isDemoCheckoutAllowed(razorpayConfigured);

    if (!razorpayConfigured && !demoAllowed) {
      return NextResponse.json(
        { error: 'Payment gateway is not configured. Please try again later.' },
        { status: 503 }
      );
    }

    if (supabaseConfigured && !isSupabaseAdminConfigured()) {
      return NextResponse.json(
        { error: 'Server database configuration is incomplete.' },
        { status: 503 }
      );
    }

    // Aggregate duplicate product/variant lines to validate stock accurately
    const aggregatedMap = new Map<string, { product_id: string; variant_id: string | null; quantity: number }>();
    for (const item of input.items) {
      const key = `${item.product_id}__${item.variant_id || 'default'}`;
      const existing = aggregatedMap.get(key);
      if (existing) {
        existing.quantity += item.quantity;
      } else {
        aggregatedMap.set(key, {
          product_id: item.product_id,
          variant_id: item.variant_id || null,
          quantity: item.quantity,
        });
      }
    }
    const requestedItems = Array.from(aggregatedMap.values());

    let userId: string | null = null;
    let siteSettings: Pick<SiteSettings, 'currency_code' | 'tax_rate' | 'tax_inclusive'> = {
      currency_code: DEFAULT_SITE_SETTINGS.currency_code,
      tax_rate: DEFAULT_SITE_SETTINGS.tax_rate,
      tax_inclusive: DEFAULT_SITE_SETTINGS.tax_inclusive,
    };
    let selectedMethod: ShippingMethod | null = null;
    const verifiedItems: VerifiedLineItem[] = [];
    let discountAmount = 0;
    let appliedCouponCode: string | null = null;

    if (supabaseConfigured) {
      const serverSupabase = createServerSupabaseClient();
      const {
        data: { user },
      } = await serverSupabase.auth.getUser();
      userId = user?.id || null;

      const admin = createAdminSupabaseClient();

      // Fetch trusted settings and shipping methods in parallel
      const [{ data: settingsRow }, { data: shippingRows }] = await Promise.all([
        admin.from('site_settings').select('currency_code, tax_rate, tax_inclusive').limit(1).maybeSingle(),
        admin
          .from('shipping_methods')
          .select('*')
          .eq('is_active', true)
          .order('sort_order', { ascending: true }),
      ]);

      if (settingsRow) {
        siteSettings = settingsRow as Pick<SiteSettings, 'currency_code' | 'tax_rate' | 'tax_inclusive'>;
      }

      const activeMethods = (shippingRows || []) as ShippingMethod[];
      selectedMethod =
        (input.shipping_method_id
          ? activeMethods.find((m) => m.id === input.shipping_method_id)
          : undefined) ||
        (input.shipping_method
          ? activeMethods.find((m) => m.name.toLowerCase() === input.shipping_method!.toLowerCase())
          : undefined) ||
        activeMethods[0] ||
        null;

      // Reject unknown products or fetch authoritative pricing & stock from DB
      const productIds = Array.from(new Set(requestedItems.map((i) => i.product_id)));
      const { data: productRows, error: productsError } = await admin
        .from('products')
        .select('*, images:product_images(image_url, sort_order), variants:product_variants(*)')
        .in('id', productIds)
        .eq('status', 'active');

      if (productsError) {
        return NextResponse.json({ error: 'Could not verify products.' }, { status: 500 });
      }

      const productMap = new Map<string, Product>();
      for (const row of (productRows || []) as Product[]) {
        productMap.set(row.id, row);
      }

      for (const reqItem of requestedItems) {
        const product = productMap.get(reqItem.product_id);
        if (!product) {
          return NextResponse.json(
            { error: 'One or more items in your bag are no longer available.' },
            { status: 400 }
          );
        }

        const effective = getEffectivePrice(product);
        let unitPrice = effective.current;
        let variantInfo: ProductVariant['option_values'] | null = null;
        let resolvedVariantId: string | null = null;

        if (reqItem.variant_id) {
          const variant = (product.variants || []).find((v) => v.id === reqItem.variant_id);
          if (!variant) {
            return NextResponse.json(
              { error: `Selected option for "${product.title}" is no longer available.` },
              { status: 400 }
            );
          }
          if (product.track_inventory && !product.allow_backorders && variant.stock_quantity < reqItem.quantity) {
            return NextResponse.json(
              { error: `Insufficient stock for "${product.title}".` },
              { status: 409 }
            );
          }
          resolvedVariantId = variant.id;
          variantInfo = variant.option_values || null;
          if (variant.price !== null && variant.price !== undefined) {
            unitPrice = Number(variant.price);
          }
        } else if (
          product.track_inventory &&
          !product.allow_backorders &&
          product.stock_quantity < reqItem.quantity
        ) {
          return NextResponse.json(
            { error: `Insufficient stock for "${product.title}".` },
            { status: 409 }
          );
        }

        const sortedImages = [...(product.images || [])].sort((a, b) => a.sort_order - b.sort_order);
        const lineTotal = roundCurrency(unitPrice * reqItem.quantity);

        verifiedItems.push({
          product_id: product.id,
          raw_product_id: product.id,
          category_id: product.category_id || null,
          variant_id: resolvedVariantId,
          title: product.title,
          image_url: sortedImages[0]?.image_url || null,
          variant_info: variantInfo,
          quantity: reqItem.quantity,
          unit_price: roundCurrency(unitPrice),
          line_total: lineTotal,
        });
      }

      const subtotalCheck = roundCurrency(
        verifiedItems.reduce((sum, item) => sum + item.line_total, 0)
      );

      // Re-validate coupon strictly on the server
      if (input.coupon_code && input.coupon_code.trim()) {
        const couponRes = await validateCouponServer({
          code: input.coupon_code.trim(),
          subtotal: subtotalCheck,
          items: verifiedItems.map((i) => ({
            product_id: i.raw_product_id,
            category_id: i.category_id,
            line_total: i.line_total,
          })),
          userId,
          email: input.email,
        });

        if (!couponRes.valid) {
          return NextResponse.json(
            { error: couponRes.error || 'Coupon is no longer valid.' },
            { status: 400 }
          );
        }

        appliedCouponCode = couponRes.code || null;
        discountAmount = couponRes.discount;
      }
    } else {
      // Non-production demo mode without Supabase
      selectedMethod =
        (input.shipping_method_id
          ? DEFAULT_SHIPPING_METHODS.find((m) => m.id === input.shipping_method_id)
          : undefined) || DEFAULT_SHIPPING_METHODS[0];

      for (const reqItem of requestedItems) {
        const product = DEFAULT_PRODUCTS.find((p) => p.id === reqItem.product_id);
        if (!product) {
          return NextResponse.json(
            { error: 'One or more items in your bag are no longer available.' },
            { status: 400 }
          );
        }
        const effective = getEffectivePrice(product);
        verifiedItems.push({
          product_id: null,
          raw_product_id: product.id,
          category_id: product.category_id || null,
          variant_id: null,
          title: product.title,
          image_url: product.images?.[0]?.image_url || null,
          variant_info: null,
          quantity: reqItem.quantity,
          unit_price: roundCurrency(effective.current),
          line_total: roundCurrency(effective.current * reqItem.quantity),
        });
      }

      const subtotalCheck = roundCurrency(
        verifiedItems.reduce((sum, item) => sum + item.line_total, 0)
      );
      if (input.coupon_code) {
        const clean = input.coupon_code.trim().toUpperCase();
        if (clean === 'WELCOME10' && subtotalCheck >= 2000) {
          appliedCouponCode = clean;
          discountAmount = Math.round(subtotalCheck * 0.1);
        } else if (clean === 'FLAT500' && subtotalCheck >= 5000) {
          appliedCouponCode = clean;
          discountAmount = 500;
        }
      }
    }

    const subtotal = roundCurrency(
      verifiedItems.reduce((sum, item) => sum + item.line_total, 0)
    );
    const freeThreshold = selectedMethod?.free_shipping_threshold;
    const shippingCost =
      selectedMethod &&
      freeThreshold !== null &&
      freeThreshold !== undefined &&
      subtotal >= Number(freeThreshold)
        ? 0
        : roundCurrency(Number(selectedMethod?.price ?? 0));
    const shippingMethodName = selectedMethod?.name || 'Standard Courier';
    const taxable = Math.max(0, roundCurrency(subtotal - discountAmount));
    const taxAmount = siteSettings.tax_inclusive
      ? 0
      : roundCurrency((taxable * Number(siteSettings.tax_rate || 0)) / 100);
    const total = roundCurrency(Math.max(0, taxable + shippingCost + taxAmount));
    const currency = siteSettings.currency_code || 'INR';

    if (total <= 0) {
      return NextResponse.json(
        { error: 'Order total must be greater than zero.' },
        { status: 400 }
      );
    }

    let orderId = `demo-${Date.now()}`;
    let orderNumber = `ORD-${Math.floor(10000 + Math.random() * 90000)}`;

    if (supabaseConfigured) {
      const admin = createAdminSupabaseClient();
      const { data: order, error: orderError } = await admin
        .from('orders')
        .insert({
          user_id: userId,
          email: input.email.trim().toLowerCase(),
          shipping_address: input.shipping_address,
          billing_address: input.shipping_address,
          shipping_method: shippingMethodName,
          shipping_cost: shippingCost,
          subtotal,
          discount_amount: discountAmount,
          tax_amount: taxAmount,
          total,
          coupon_code: appliedCouponCode,
          payment_status: 'pending',
          fulfillment_status: 'pending',
        })
        .select('*')
        .single();

      if (orderError || !order) {
        return NextResponse.json(
          { error: orderError?.message || 'Could not create order' },
          { status: 500 }
        );
      }

      orderId = order.id;
      orderNumber = order.order_number;

      const { error: itemsError } = await admin.from('order_items').insert(
        verifiedItems.map((item) => ({
          order_id: orderId,
          product_id: item.product_id,
          variant_id: item.variant_id,
          title: item.title,
          image_url: item.image_url,
          variant_info: item.variant_info,
          quantity: item.quantity,
          unit_price: item.unit_price,
          line_total: item.line_total,
        }))
      );

      if (itemsError) {
        await admin.from('orders').delete().eq('id', orderId);
        return NextResponse.json(
          { error: 'Could not save order items. Please try again.' },
          { status: 500 }
        );
      }

      await admin.from('order_timeline').insert({
        order_id: orderId,
        status: 'pending',
        note: 'Order created — awaiting Razorpay payment confirmation.',
        created_by: userId,
      });
    }

    if (!razorpayConfigured && demoAllowed) {
      return NextResponse.json({
        orderId,
        orderNumber,
        razorpayOrderId: null,
        amount: Math.round(total * 100),
        currency,
        total,
        demoMode: true,
      });
    }

    const razorpay = getRazorpayClient();
    const rzpOrder = await razorpay.orders.create({
      amount: Math.round(total * 100),
      currency,
      receipt: orderNumber,
      notes: { order_id: orderId, order_number: orderNumber },
    });

    if (supabaseConfigured) {
      const admin = createAdminSupabaseClient();
      const { error: updateErr } = await admin
        .from('orders')
        .update({ razorpay_order_id: rzpOrder.id })
        .eq('id', orderId);

      if (updateErr) {
        return NextResponse.json(
          { error: 'Could not attach payment order. Please try again.' },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({
      orderId,
      orderNumber,
      razorpayOrderId: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency,
      keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || process.env.RAZORPAY_KEY_ID,
      total,
      demoMode: false,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Checkout initialization failed' },
      { status: 500 }
    );
  }
}
