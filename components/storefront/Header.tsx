
'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Search,
  ShoppingBag,
  User,
  Heart,
  Menu,
  X,
} from 'lucide-react';

import { useSiteSettings } from '@/components/providers/SiteSettingsProvider';
import { useCart } from '@/components/providers/CartProvider';
import { useAuth } from '@/components/providers/AuthProvider';
import { useWishlist } from '@/components/providers/WishlistProvider';
import { SearchModal } from './SearchModal';

const NAV_LINKS = [
  { href: '/products', label: 'Shop All' },
  { href: '/products?category=apparel', label: 'Apparel' },
  { href: '/products?category=leather-goods', label: 'Leather Goods' },
  { href: '/products?category=home-objects', label: 'Home & Living' },
  { href: '/products?category=apothecary', label: 'Beauty & Care' },
  { href: '/products?category=timepieces', label: 'Watches' },
  { href: '/about', label: 'About Us' },
];

export function Header() {
  const settings = useSiteSettings();

  const {
    itemCount,
    setIsOpen,
    cartIconRef,
    cartIconControls,
    showPlusOne,
  } = useCart();

  const { user, isAdmin } = useAuth();
  const { wishlistIds } = useWishlist();
  const pathname = usePathname();

  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);

    onScroll();

    window.addEventListener('scroll', onScroll, { passive: true });

    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
    };

    window.addEventListener('keydown', onKey);

    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <>
      {/* Announcement Bar */}
      {settings.announcement_bar_active &&
        settings.announcement_bar_text && (
          <div
            style={{
              backgroundColor:
                settings.announcement_bar_color || '#111111',
            }}
            className="relative z-40 border-b border-[#C6AD87]/15 px-4 py-2.5 text-center text-[10px] font-medium uppercase tracking-[0.16em] text-[#E9E5DE] sm:text-[11px]"
          >
            {settings.announcement_bar_link ? (
              <Link
                href={settings.announcement_bar_link}
                className="transition-colors hover:text-[#C6AD87]"
              >
                {settings.announcement_bar_text}
              </Link>
            ) : (
              settings.announcement_bar_text
            )}
          </div>
        )}

      {/* Main Header */}
      <motion.header
        initial={false}
        animate={{ height: scrolled ? 64 : 84 }}
        transition={{ duration: 0.25, ease: [0.25, 0.1, 0.25, 1] }}
        className={`sticky top-0 z-40 w-full border-b transition-colors duration-300 ${
          scrolled
            ? 'border-[#C6AD87]/20 bg-[#111111]/95 shadow-lg backdrop-blur-md'
            : 'border-[#C6AD87]/10 bg-[#111111]'
        }`}
      >
        <div className="mx-auto flex h-full max-w-container items-center justify-between px-5 sm:px-6 lg:px-16">

          {/* Logo and Mobile Menu */}
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="cursor-pointer p-1 text-[#E9E5DE] transition-colors hover:text-[#C6AD87] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <Link
              href="/"
              className="flex items-center gap-2 font-serif text-2xl tracking-[0.08em] text-[#D6C09D] transition-colors hover:text-[#E5D2B1]"
            >
              {settings.logo_url ? (
                <Image
                  src={settings.logo_url}
                  alt={settings.site_name}
                  width={128}
                  height={32}
                  className="h-7 w-auto object-contain"
                  priority
                />
              ) : (
                <span>{settings.site_name}</span>
              )}
            </Link>
          </div>

          {/* Desktop Navigation */}
          <nav
            className="hidden items-center gap-6 xl:gap-8 lg:flex"
            aria-label="Main navigation"
          >
            {NAV_LINKS.map((link) => {
              const active =
                pathname === link.href ||
                (link.href !== '/products' &&
                  link.href.startsWith('/products?') &&
                  pathname === '/products');

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`relative whitespace-nowrap text-[11px] font-medium uppercase tracking-[0.1em] transition-colors duration-300 hover:text-[#C6AD87] xl:text-[12px] ${
                    active
                      ? 'text-[#C6AD87]'
                      : 'text-[#E9E5DE]'
                  }`}
                >
                  {link.label}
                  {active && (
                    <span className="absolute -bottom-2 left-0 h-px w-full bg-[#C6AD87]" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Header Actions */}
          <div className="flex items-center gap-3 sm:gap-5">

            {/* Search */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search products"
              className="cursor-pointer p-1 text-[#E9E5DE] transition-colors hover:text-[#C6AD87]"
            >
              <Search className="h-[19px] w-[19px]" strokeWidth={1.5} />
            </button>

            {/* Wishlist */}
            <Link
              href="/account/wishlist"
              aria-label="Wishlist"
              className="relative hidden p-1 text-[#E9E5DE] transition-colors hover:text-[#C6AD87] sm:block"
            >
              <Heart className="h-[19px] w-[19px]" strokeWidth={1.5} />

              {wishlistIds.length > 0 && (
                <span className="absolute -right-1.5 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#C6AD87] px-1 text-[9px] font-semibold text-[#111111]">
                  {wishlistIds.length}
                </span>
              )}
            </Link>

            {/* Account */}
            <Link
              href={user ? '/account' : '/account/auth'}
              aria-label="Account"
              className="p-1 text-[#E9E5DE] transition-colors hover:text-[#C6AD87]"
            >
              <User className="h-[19px] w-[19px]" strokeWidth={1.5} />
            </Link>

            {/* Admin */}
            {isAdmin && (
              <Link
                href="/admin"
                className="hidden rounded-sm border border-[#C6AD87]/40 px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.1em] text-[#D6C09D] transition-colors hover:bg-[#C6AD87] hover:text-[#111111] md:inline-block"
              >
                Admin
              </Link>
            )}

            {/* Shopping Cart */}
            <motion.button
              ref={cartIconRef}
              animate={cartIconControls}
              type="button"
              onClick={() => setIsOpen(true)}
              aria-label="Open shopping bag"
              className="relative cursor-pointer p-1 text-[#E9E5DE] transition-colors hover:text-[#C6AD87]"
            >
              <ShoppingBag
                className="h-[19px] w-[19px]"
                strokeWidth={1.5}
              />

              {itemCount > 0 && (
                <span className="absolute -right-2 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#C6AD87] px-1 text-[9px] font-semibold text-[#111111]">
                  {itemCount}
                </span>
              )}

              <AnimatePresence>
                {showPlusOne && (
                  <motion.span
                    initial={{ opacity: 0, scale: 0.4, y: 4 }}
                    animate={{ opacity: 1, scale: 1, y: -16 }}
                    exit={{ opacity: 0, scale: 0.6, y: -24 }}
                    transition={{
                      type: 'spring',
                      stiffness: 420,
                      damping: 18,
                    }}
                    className="pointer-events-none absolute -right-2 -top-2 rounded-full bg-[#C6AD87] px-1.5 py-0.5 text-[10px] font-semibold text-[#111111]"
                  >
                    +1
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>
          </div>
        </div>
      </motion.header>

      {/* Mobile Full-Screen Menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 z-50 flex flex-col bg-[#111111] p-6 text-[#E9E5DE]"
          >
            <div className="flex items-center justify-between border-b border-[#C6AD87]/20 pb-5">
              <Link
                href="/"
                className="font-serif text-2xl tracking-[0.08em] text-[#D6C09D]"
              >
                {settings.site_name}
              </Link>

              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close menu"
                className="cursor-pointer p-2 text-[#E9E5DE] transition-colors hover:text-[#C6AD87]"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <motion.nav
              initial="hidden"
              animate="visible"
              variants={{
                visible: {
                  transition: {
                    staggerChildren: 0.06,
                    delayChildren: 0.08,
                  },
                },
              }}
              className="mt-12 flex flex-col gap-6"
            >
              {NAV_LINKS.map((link) => (
                <motion.div
                  key={link.href}
                  variants={{
                    hidden: { opacity: 0, x: -24 },
                    visible: { opacity: 1, x: 0 },
                  }}
                >
                  <Link
                    href={link.href}
                    className="font-serif text-3xl text-[#E9E5DE] transition-colors hover:text-[#C6AD87]"
                  >
                    {link.label}
                  </Link>
                </motion.div>
              ))}

              <motion.div
                variants={{
                  hidden: { opacity: 0, x: -24 },
                  visible: { opacity: 1, x: 0 },
                }}
                className="mt-6 flex flex-col gap-4 border-t border-[#C6AD87]/20 pt-6"
              >
                <Link
                  href={user ? '/account' : '/account/auth'}
                  className="text-sm uppercase tracking-[0.12em] transition-colors hover:text-[#C6AD87]"
                >
                  My Account
                </Link>

                <Link
                  href="/account/wishlist"
                  className="text-sm uppercase tracking-[0.12em] transition-colors hover:text-[#C6AD87]"
                >
                  Wishlist ({wishlistIds.length})
                </Link>

                <Link
                  href="/contact"
                  className="text-sm uppercase tracking-[0.12em] transition-colors hover:text-[#C6AD87]"
                >
                  Contact
                </Link>
              </motion.div>
            </motion.nav>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Search Modal */}
      <SearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
      />
    </>
  );
}
