
'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { Heart, Eye, ShoppingBag } from 'lucide-react';
import type { Product } from '@/types';
import {
  formatCurrency,
  getEffectivePrice,
  isNewProduct,
  shimmerBlurDataURL,
} from '@/lib/utils';
import { useCart } from '@/components/providers/CartProvider';
import { useWishlist } from '@/components/providers/WishlistProvider';
import { useSiteSettings } from '@/components/providers/SiteSettingsProvider';

interface ProductCardProps {
  product: Product;
  onQuickView?: (product: Product) => void;
  priority?: boolean;
}

export function ProductCard({
  product,
  onQuickView,
  priority = false,
}: ProductCardProps) {
  const settings = useSiteSettings();
  const { addItem } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();

  const imageWrapRef = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState(false);

  const images = product.images || [];

  const primaryImage =
    images[0]?.image_url ||
    'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=900&q=80';

  const secondaryImage = images[1]?.image_url || null;

  const { current, original, onSale } = getEffectivePrice(product);

  const showNew =
    product.tags?.includes('new') ||
    isNewProduct(product.created_at, 10);

  const wishlisted = isWishlisted(product.id);

  const outOfStock =
    product.track_inventory &&
    !product.allow_backorders &&
    product.stock_quantity <= 0;

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (outOfStock) return;

    const rect =
      imageWrapRef.current?.getBoundingClientRect() || null;

    addItem(
      {
        product_id: product.id,
        variant_id: null,
        slug: product.slug,
        title: product.title,
        image_url: primaryImage,
        price: current,
        quantity: 1,
        max_stock: product.track_inventory
          ? product.stock_quantity
          : 99,
        variant_label: null,
        variant_info: null,
      },
      rect
    );
  };

  return (
    <motion.article
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="group flex flex-col"
    >
      {/* Product Image */}
      <div
        ref={imageWrapRef}
        className="relative aspect-[3/4] w-full overflow-hidden border border-[#C6AD87]/15 bg-[#202020] transition-colors duration-300 group-hover:border-[#C6AD87]/40"
      >
        <Link
          href={`/products/${product.slug}`}
          className="block h-full w-full"
        >
          <Image
            src={primaryImage}
            alt={product.title}
            fill
            sizes="(max-width: 768px) 50vw, 25vw"
            priority={priority}
            placeholder="blur"
            blurDataURL={shimmerBlurDataURL}
            style={{
              transform: hovered ? 'scale(1.05)' : 'scale(1)',
              transition:
                'transform 0.5s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.4s ease',
            }}
            className="object-cover"
          />

          {secondaryImage && (
            <Image
              src={secondaryImage}
              alt={`${product.title} alternate view`}
              fill
              sizes="(max-width: 768px) 50vw, 25vw"
              style={{
                opacity: hovered ? 1 : 0,
                transform: hovered ? 'scale(1.05)' : 'scale(1)',
                transition:
                  'opacity 0.45s cubic-bezier(0.4, 0, 0.2, 1), transform 0.5s cubic-bezier(0.4, 0, 0.2, 1)',
              }}
              className="object-cover"
            />
          )}
        </Link>

        {/* Product Badges */}
        <div className="pointer-events-none absolute left-3 top-3 flex flex-col gap-2">
          {onSale && (
            <span className="rounded-sm border border-[#E8A3A3]/20 bg-[#642D30] px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-[#FFE5E5]">
              Sale
            </span>
          )}

          {!onSale && showNew && (
            <motion.span
              animate={{ opacity: [1, 0.75, 1] }}
              transition={{
                duration: 2.4,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
              className="rounded-sm bg-[#C6AD87] px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-[#111111]"
            >
              New Arrival
            </motion.span>
          )}

          {outOfStock && (
            <span className="rounded-sm border border-white/20 bg-[#222222]/95 px-2.5 py-1 text-[9px] font-medium uppercase tracking-[0.12em] text-[#E9E5DE]">
              Sold Out
            </span>
          )}
        </div>

        {/* Wishlist and Quick View */}
        <div className="absolute right-3 top-3 flex flex-col gap-2">
          <motion.button
            type="button"
            whileTap={{ scale: 0.85 }}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              toggleWishlist(product.id, product.title);
            }}
            aria-label={
              wishlisted
                ? 'Remove from wishlist'
                : 'Add to wishlist'
            }
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#C6AD87]/25 bg-[#171717]/90 text-[#E9E5DE] shadow-lg backdrop-blur-md transition-all duration-300 hover:border-[#C6AD87] hover:bg-[#C6AD87] hover:text-[#111111]"
          >
            <motion.span
              animate={{
                scale: wishlisted ? [1, 1.3, 1] : 1,
              }}
              transition={{ duration: 0.25 }}
            >
              <Heart
                className={`h-4 w-4 ${
                  wishlisted
                    ? 'fill-[#C6AD87] text-[#C6AD87]'
                    : ''
                }`}
                strokeWidth={1.6}
              />
            </motion.span>
          </motion.button>

          {onQuickView && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onQuickView(product);
              }}
              aria-label="Quick view"
              className="hidden h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#C6AD87]/25 bg-[#171717]/90 text-[#E9E5DE] opacity-0 shadow-lg backdrop-blur-md transition-all duration-300 hover:border-[#C6AD87] hover:bg-[#C6AD87] hover:text-[#111111] group-hover:opacity-100 sm:flex"
            >
              <Eye className="h-4 w-4" strokeWidth={1.6} />
            </button>
          )}
        </div>

        {/* Quick Add Button */}
        <motion.div
          initial={false}
          animate={{
            y: hovered ? 0 : 20,
            opacity: hovered ? 1 : 0,
          }}
          transition={{
            duration: 0.28,
            delay: hovered ? 0.08 : 0,
            ease: [0.25, 0.1, 0.25, 1],
          }}
          className="absolute inset-x-3 bottom-3 hidden sm:block"
        >
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            disabled={outOfStock}
            onClick={handleQuickAdd}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-sm border border-[#C6AD87] bg-[#C6AD87] py-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#111111] shadow-lg transition-all duration-300 hover:border-[#E5D2B1] hover:bg-[#E5D2B1] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <ShoppingBag className="h-4 w-4" />
            {outOfStock ? 'Out of Stock' : 'Quick Add'}
          </motion.button>
        </motion.div>
      </div>

      {/* Product Information */}
      <div className="mt-4 flex flex-col gap-1.5">
        {product.category?.name && (
          <span className="text-[10px] font-medium uppercase tracking-[0.16em] text-[#C6AD87]">
            {product.category.name}
          </span>
        )}

        <Link
          href={`/products/${product.slug}`}
          className="line-clamp-1 font-serif text-[18px] leading-snug text-[#F0ECE4] transition-colors duration-300 hover:text-[#C6AD87]"
        >
          {product.title}
        </Link>

        <div className="mt-1 flex items-center gap-2 text-sm">
          <span
            className={
              onSale
                ? 'font-medium text-[#E59A9A]'
                : 'font-medium text-[#E9E5DE]'
            }
          >
            {formatCurrency(
              current,
              settings.currency_symbol,
              settings.currency_code
            )}
          </span>

          {onSale && original && (
            <span className="text-xs text-[#858078] line-through">
              {formatCurrency(
                original,
                settings.currency_symbol,
                settings.currency_code
              )}
            </span>
          )}
        </div>
      </div>
    </motion.article>
  );
}
