'use client';

import React, { useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Star, ShoppingBag, ArrowRight } from 'lucide-react';
import type { Product } from '@/types';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { formatCurrency, getEffectivePrice } from '@/lib/utils';
import { useCart } from '@/components/providers/CartProvider';
import { useSiteSettings } from '@/components/providers/SiteSettingsProvider';

const SIZES = ['XS', 'S', 'M', 'L', 'XL'];

export function QuickViewModal({
  product,
  onClose,
}: {
  product: Product | null;
  onClose: () => void;
}) {
  const settings = useSiteSettings();
  const { addItem } = useCart();
  const imgRef = useRef<HTMLDivElement>(null);
  const [selectedSize, setSelectedSize] = useState('M');

  if (!product) return null;

  const { current, original, onSale } = getEffectivePrice(product);
  const img =
    product.images?.[0]?.image_url ||
    'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=900&q=80';
  const showSizes = product.category?.slug === 'apparel';
  const outOfStock = product.track_inventory && !product.allow_backorders && product.stock_quantity <= 0;

  const handleAdd = () => {
    addItem(
      {
        product_id: product.id,
        variant_id: null,
        slug: product.slug,
        title: product.title,
        image_url: img,
        price: current,
        quantity: 1,
        max_stock: product.track_inventory ? product.stock_quantity : 99,
        variant_label: showSizes ? `Size: ${selectedSize}` : null,
        variant_info: showSizes ? [{ option_name: 'Size', value: selectedSize }] : null,
      },
      imgRef.current?.getBoundingClientRect() || null
    );
    onClose();
  };

  return (
    <Modal open={Boolean(product)} onClose={onClose} size="lg">
      <div className="grid grid-cols-1 md:grid-cols-2">
        <div ref={imgRef} className="relative aspect-[3/4] w-full bg-bg-secondary md:aspect-auto md:min-h-[420px]">
          <Image src={img} alt={product.title} fill sizes="400px" className="object-cover" />
        </div>
        <div className="flex flex-col justify-between p-6 sm:p-8">
          <div>
            <p className="label-tracked text-ink-secondary">{product.category?.name || 'Collection'}</p>
            <h3 className="mt-2 font-serif text-2xl text-ink-primary">{product.title}</h3>

            <div className="mt-2 flex items-center gap-2">
              <div className="flex items-center text-amber-500">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`h-3.5 w-3.5 ${
                      i < Math.round(product.rating_avg || 5) ? 'fill-amber-500' : 'text-gray-200'
                    }`}
                  />
                ))}
              </div>
              <span className="text-xs text-ink-secondary">
                ({product.rating_count || 0} reviews)
              </span>
            </div>

            <div className="mt-4 flex items-baseline gap-2">
              <span className={`text-xl font-medium ${onSale ? 'text-sale' : 'text-ink-primary'}`}>
                {formatCurrency(current, settings.currency_symbol, settings.currency_code)}
              </span>
              {onSale && original && (
                <span className="text-sm text-ink-secondary line-through">
                  {formatCurrency(original, settings.currency_symbol, settings.currency_code)}
                </span>
              )}
            </div>

            <p className="mt-4 text-sm text-ink-secondary leading-relaxed">
              {product.short_description}
            </p>

            {showSizes && (
              <div className="mt-6">
                <p className="label-tracked mb-2.5 text-ink-secondary">Size</p>
                <div className="flex flex-wrap gap-2">
                  {SIZES.map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setSelectedSize(size)}
                      className={`h-9 min-w-[44px] cursor-pointer rounded-md border px-3 text-xs font-medium transition-colors ${
                        selectedSize === size
                          ? 'border-ink-primary bg-ink-primary text-white'
                          : 'border-strong text-ink-primary hover:border-ink-primary'
                      }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="mt-8 space-y-3">
            <Button
              variant="primary"
              size="lg"
              fullWidth
              disabled={outOfStock}
              onClick={handleAdd}
            >
              <ShoppingBag className="h-4 w-4" />
              {outOfStock ? 'Out of Stock' : 'Add to Bag'}
            </Button>
            <Link
              href={`/products/${product.slug}`}
              onClick={onClose}
              className="flex items-center justify-center gap-1.5 py-2 text-xs font-medium uppercase tracking-[0.1em] text-ink-secondary hover:text-accent transition-colors"
            >
              View Full Details <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </Modal>
  );
}
