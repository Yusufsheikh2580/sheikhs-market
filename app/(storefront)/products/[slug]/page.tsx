import React from 'react';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getProductBySlug, getSiteSettings } from '@/lib/data';
import { ProductDetailClient } from '@/components/storefront/ProductDetailClient';

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const { product } = await getProductBySlug(params.slug);
  if (!product) return { title: 'Product Not Found' };
  return {
    title: product.meta_title || product.title,
    description: product.meta_description || product.short_description || undefined,
    openGraph: {
      title: product.title,
      description: product.short_description || undefined,
      images: product.og_image_url
        ? [product.og_image_url]
        : product.images?.[0]?.image_url
        ? [product.images[0].image_url]
        : undefined,
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: { slug: string };
}) {
  const [{ product, reviews, related }, settings] = await Promise.all([
    getProductBySlug(params.slug),
    getSiteSettings(),
  ]);

  if (!product) notFound();

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.title,
    description: product.short_description,
    sku: product.sku,
    image: product.images?.map((i) => i.image_url),
    offers: {
      '@type': 'Offer',
      priceCurrency: settings.currency_code,
      price: product.sale_price ?? product.price,
      availability:
        product.stock_quantity > 0
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
    },
    aggregateRating:
      product.rating_count > 0
        ? {
            '@type': 'AggregateRating',
            ratingValue: product.rating_avg,
            reviewCount: product.rating_count,
          }
        : undefined,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ProductDetailClient
        product={product}
        initialReviews={reviews}
        relatedProducts={related}
      />
    </>
  );
}
