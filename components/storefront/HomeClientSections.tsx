
'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { ArrowRight, Star } from 'lucide-react';
import type { Category, Product, SocialPost, Testimonial } from '@/types';
import { ProductCard } from './ProductCard';
import { QuickViewModal } from './QuickViewModal';
import { Reveal } from './Reveal';

export function HomeProductShowcase({
  title,
  eyebrow,
  products,
  viewAllHref,
}: {
  title: string;
  eyebrow: string;
  products: Product[];
  viewAllHref: string;
}) {
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  return (
    <section className="w-full bg-[#111111] px-6 py-20 lg:px-16 lg:py-24">
      <div className="mx-auto max-w-container">
        <Reveal>
          <div className="mb-12 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="label-tracked text-[#C6AD87]">{eyebrow}</p>
              <h2 className="mt-2 font-serif text-[36px] text-[#F5F1E9] lg:text-[44px]">
                {title}
              </h2>
            </div>
            <Link
              href={viewAllHref}
              className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.1em] text-[#E9E5DE] transition-colors hover:text-[#C6AD87]"
            >
              View All <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </Reveal>

        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.1 }}
          variants={{ visible: { transition: { staggerChildren: 0.08 } } }}
          className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4"
        >
          {products.map((product) => (
            <motion.div
              key={product.id}
              variants={{
                hidden: { opacity: 0, y: 30 },
                visible: {
                  opacity: 1,
                  y: 0,
                  transition: { duration: 0.6, ease: [0.25, 0.1, 0.25, 1] },
                },
              }}
            >
              <ProductCard product={product} onQuickView={setQuickViewProduct} />
            </motion.div>
          ))}
        </motion.div>

        <QuickViewModal
          product={quickViewProduct}
          onClose={() => setQuickViewProduct(null)}
        />
      </div>
    </section>
  );
}

export function FeaturedCategoriesRow({ categories }: { categories: Category[] }) {
  return (
    <section className="w-full bg-[#171717] px-6 py-20 lg:px-16 lg:py-24">
      <div className="mx-auto max-w-container">
        <Reveal>
          <div className="mb-12">
            <p className="label-tracked text-[#C6AD87]">Curated Disciplines</p>
            <h2 className="mt-2 font-serif text-[36px] text-[#F5F1E9] lg:text-[44px]">
              Shop by Category
            </h2>
          </div>
        </Reveal>

        <div className="no-scrollbar flex gap-6 overflow-x-auto pb-4">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/products?category=${cat.slug}`}
              className="group flex w-[240px] shrink-0 flex-col sm:w-[280px]"
            >
              <div className="relative aspect-[4/5] w-full overflow-hidden border border-[#39332B] bg-[#202020]">
                <Image
                  src={
                    cat.image_url ||
                    'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=800&q=80'
                  }
                  alt={cat.name}
                  fill
                  sizes="280px"
                  className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                />
              </div>
              <div className="mt-4 flex items-center justify-between">
                <h3 className="font-serif text-xl text-[#F5F1E9] transition-colors group-hover:text-[#C6AD87]">
                  {cat.name}
                </h3>
                <ArrowRight className="h-4 w-4 text-[#C6AD87] transition-transform group-hover:translate-x-1" />
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

export function TestimonialsSection({ testimonials }: { testimonials: Testimonial[] }) {
  return (
    <section className="w-full bg-[#111111] px-6 py-20 lg:px-16 lg:py-24">
      <div className="mx-auto max-w-container">
        <Reveal>
          <div className="mb-12 text-center">
            <p className="label-tracked text-[#C6AD87]">Client Voices</p>
            <h2 className="mt-2 font-serif text-[36px] text-[#F5F1E9] lg:text-[44px]">
              Worn, used & lived with
            </h2>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {testimonials.map((t) => (
            <Reveal key={t.id}>
              <div className="flex h-full flex-col justify-between border border-[#39332B] bg-[#1B1B1B] p-8">
                <div>
                  <div className="flex items-center gap-1 text-[#C6AD87]">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`h-4 w-4 ${
                          i < t.rating ? 'fill-[#C6AD87] text-[#C6AD87]' : 'text-[#514A40]'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="mt-6 font-serif text-lg leading-relaxed text-[#E9E5DE]">
                    &ldquo;{t.quote}&rdquo;
                  </p>
                </div>
                <div className="mt-8 border-t border-[#39332B] pt-4">
                  <p className="text-sm font-medium text-[#F5F1E9]">{t.author_name}</p>
                  {t.author_role && (
                    <p className="text-xs text-[#AAA49A]">{t.author_role}</p>
                  )}
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function SocialFeedSection({ posts }: { posts: SocialPost[] }) {
  return (
    <section className="w-full bg-[#171717] px-6 py-20 lg:px-16 lg:py-24">
      <div className="mx-auto max-w-container">
        <Reveal>
          <div className="mb-10 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <p className="label-tracked text-[#C6AD87]">@Sheikh&apos;s Market.studio</p>
              <h2 className="mt-2 font-serif text-[36px] text-[#F5F1E9]">
                From the Studio Feed
              </h2>
            </div>
            <a
              href="https://instagram.com"
              target="_blank"
              rel="noreferrer"
              className="text-xs font-medium uppercase tracking-[0.1em] text-[#AAA49A] transition-colors hover:text-[#C6AD87]"
            >
              Follow on Instagram
            </a>
          </div>
        </Reveal>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {posts.map((post) => (
            <a
              key={post.id}
              href={post.post_url || '#'}
              target="_blank"
              rel="noreferrer"
              className="group relative aspect-square overflow-hidden bg-[#202020]"
            >
              <Image
                src={post.image_url}
                alt={post.caption || 'Studio lifestyle'}
                fill
                sizes="(max-width: 768px) 50vw, 16vw"
                className="object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 flex items-end bg-black/0 p-3 opacity-0 transition-all duration-300 group-hover:bg-black/50 group-hover:opacity-100">
                <p className="line-clamp-2 text-[11px] leading-snug text-white">
                  {post.caption}
                </p>
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
