import React from 'react';
import {
  getCategories,
  getHeroSlides,
  getProducts,
  getPromoBanner,
  getSiteSettings,
  getSocialPosts,
  getTestimonials,
} from '@/lib/data';
import { HeroCarousel } from '@/components/storefront/HeroCarousel';
import { TrustMarquee } from '@/components/storefront/TrustMarquee';
import { PromoBannerSection } from '@/components/storefront/PromoBannerSection';
import { NewsletterSection } from '@/components/storefront/NewsletterSection';
import {
  FeaturedCategoriesRow,
  HomeProductShowcase,
  SocialFeedSection,
  TestimonialsSection,
} from '@/components/storefront/HomeClientSections';

export const revalidate = 60;

export default async function HomePage() {
  const [
    settings,
    slides,
    categories,
    newArrivals,
    bestSellers,
    promoBanner,
    testimonials,
    socialPosts,
  ] = await Promise.all([
    getSiteSettings(),
    getHeroSlides(),
    getCategories(),
    getProducts({ sort: 'newest', limit: 4 }),
    getProducts({ sort: 'bestselling', limit: 4 }),
    getPromoBanner(),
    getTestimonials(),
    getSocialPosts(),
  ]);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: settings.site_name,
    url: process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',
    description: settings.tagline,
    contactPoint: {
      '@type': 'ContactPoint',
      email: settings.contact_email,
      telephone: settings.contact_phone,
      contactType: 'customer service',
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <HeroCarousel slides={slides} />
      <TrustMarquee />
      <FeaturedCategoriesRow categories={categories} />
      <HomeProductShowcase
        eyebrow="Just Released"
        title="New Arrivals"
        products={newArrivals}
        viewAllHref="/products?sort=newest"
      />
      <PromoBannerSection banner={promoBanner} />
      <HomeProductShowcase
        eyebrow="Signature Pieces"
        title="Best Sellers"
        products={bestSellers}
        viewAllHref="/products?sort=bestselling"
      />
      <TestimonialsSection testimonials={testimonials} />
      <SocialFeedSection posts={socialPosts} />
      <NewsletterSection />
    </>
  );
}
