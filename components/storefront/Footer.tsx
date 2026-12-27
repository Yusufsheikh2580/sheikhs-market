'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Instagram, Facebook, Twitter, Youtube } from 'lucide-react';
import { useSiteSettings } from '@/components/providers/SiteSettingsProvider';

export function Footer() {
  const settings = useSiteSettings();
  const year = new Date().getFullYear();

  return (
    <footer className="bg-[#141414] text-[#EAEAE6]">
      <div className="mx-auto max-w-container px-6 py-20 lg:px-16">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-2 lg:grid-cols-5">
          {/* Brand */}
          <div className="lg:col-span-2">
            <Link href="/" className="inline-block font-serif text-2xl tracking-[0.1em] text-white">
              {settings.logo_inverted_url ? (
                <Image
                  src={settings.logo_inverted_url}
                  alt={settings.site_name}
                  width={136}
                  height={34}
                  className="h-8 w-auto object-contain"
                />
              ) : (
                settings.site_name
              )}
            </Link>
            <p className="mt-4 max-w-xs text-sm text-white/60 leading-relaxed">
              {settings.tagline}
            </p>
            <div className="mt-6 space-y-1 text-xs text-white/50">
              <p>{settings.business_address}</p>
              <p>
                <a href={`mailto:${settings.contact_email}`} className="hover:text-white transition-colors">
                  {settings.contact_email}
                </a>
              </p>
              <p>{settings.contact_phone}</p>
            </div>
            <div className="mt-6 flex items-center gap-4">
              {settings.social_instagram && (
                <a
                  href={settings.social_instagram}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Instagram"
                  className="text-white/60 hover:text-white transition-colors"
                >
                  <Instagram className="h-4 w-4" />
                </a>
              )}
              {settings.social_facebook && (
                <a
                  href={settings.social_facebook}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Facebook"
                  className="text-white/60 hover:text-white transition-colors"
                >
                  <Facebook className="h-4 w-4" />
                </a>
              )}
              {settings.social_twitter && (
                <a
                  href={settings.social_twitter}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Twitter"
                  className="text-white/60 hover:text-white transition-colors"
                >
                  <Twitter className="h-4 w-4" />
                </a>
              )}
              {settings.social_youtube && (
                <a
                  href={settings.social_youtube}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="YouTube"
                  className="text-white/60 hover:text-white transition-colors"
                >
                  <Youtube className="h-4 w-4" />
                </a>
              )}
            </div>
          </div>

          {/* Shop */}
          <div>
            <h4 className="label-tracked text-white/90">Collection</h4>
            <ul className="mt-5 space-y-3 text-sm text-white/60">
              <li><Link href="/products" className="hover:text-white transition-colors">Shop All</Link></li>
              <li><Link href="/products?category=apparel" className="hover:text-white transition-colors">Apparel</Link></li>
              <li><Link href="/products?category=leather-goods" className="hover:text-white transition-colors">Leather Goods</Link></li>
              <li><Link href="/products?category=home-objects" className="hover:text-white transition-colors">Home Objects</Link></li>
              <li><Link href="/products?category=apothecary" className="hover:text-white transition-colors">Apothecary</Link></li>
            </ul>
          </div>

          {/* Client Care */}
          <div>
            <h4 className="label-tracked text-white/90">Client Care</h4>
            <ul className="mt-5 space-y-3 text-sm text-white/60">
              <li><Link href="/about" className="hover:text-white transition-colors">About Us</Link></li>
              <li><Link href="/contact" className="hover:text-white transition-colors">Contact</Link></li>
              <li><Link href="/faq" className="hover:text-white transition-colors">FAQ</Link></li>
              <li><Link href="/policies/shipping" className="hover:text-white transition-colors">Shipping Policy</Link></li>
              <li><Link href="/policies/returns" className="hover:text-white transition-colors">Returns Policy</Link></li>
            </ul>
          </div>

          {/* Legal & Account */}
          <div>
            <h4 className="label-tracked text-white/90">Account & Legal</h4>
            <ul className="mt-5 space-y-3 text-sm text-white/60">
              <li><Link href="/account" className="hover:text-white transition-colors">My Account</Link></li>
              <li><Link href="/account/orders" className="hover:text-white transition-colors">Order History</Link></li>
              <li><Link href="/account/wishlist" className="hover:text-white transition-colors">Wishlist</Link></li>
              <li><Link href="/policies/privacy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
              <li><Link href="/policies/terms" className="hover:text-white transition-colors">Terms of Service</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-16 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-8 sm:flex-row sm:items-center">
          <p className="text-xs text-white/40">
            © {year} {settings.site_name}. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-2 text-[10px] font-medium uppercase tracking-[0.08em] text-white/50">
            <span className="rounded border border-white/15 px-2.5 py-1">Razorpay</span>
            <span className="rounded border border-white/15 px-2.5 py-1">Visa</span>
            <span className="rounded border border-white/15 px-2.5 py-1">Mastercard</span>
            <span className="rounded border border-white/15 px-2.5 py-1">UPI</span>
            <span className="rounded border border-white/15 px-2.5 py-1">NetBanking</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
