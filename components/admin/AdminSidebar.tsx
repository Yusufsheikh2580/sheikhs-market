'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Package,
  FolderTree,
  ShoppingCart,
  Users,
  Tag,
  Settings,
  Globe,
  Image as ImageIcon,
  BarChart3,
  ExternalLink,
  Menu,
  X,
  LogOut,
} from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import { useSiteSettings } from '@/components/providers/SiteSettingsProvider';

const ADMIN_NAV = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/products', label: 'Products', icon: Package },
  { href: '/admin/categories', label: 'Categories', icon: FolderTree },
  { href: '/admin/orders', label: 'Orders', icon: ShoppingCart },
  { href: '/admin/customers', label: 'Customers', icon: Users },
  { href: '/admin/coupons', label: 'Coupons', icon: Tag },
  { href: '/admin/media', label: 'Media Library', icon: ImageIcon },
  { href: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  { href: '/admin/seo', label: 'SEO', icon: Globe },
  { href: '/admin/settings', label: 'Brand & Settings', icon: Settings },
];

export function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const settings = useSiteSettings();
  const { signOut, profile } = useAuth();
  const [open, setOpen] = useState(false);

  const handleLogout = async () => {
    await signOut();
    router.push('/');
  };

  const navContent = (
    <div className="flex h-full flex-col justify-between bg-white border-r border-subtle">
      <div>
        <div className="flex h-16 items-center justify-between border-b border-subtle px-5">
          <Link href="/admin" className="flex items-center gap-2">
            <span className="font-serif text-lg tracking-[0.06em] text-ink-primary">
              {settings.site_name}
            </span>
            <span className="rounded bg-accent/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.1em] text-accent">
              Admin
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="cursor-pointer p-1 lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="space-y-1 p-3">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === '/admin'
                ? pathname === '/admin'
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={`flex items-center gap-3 rounded-md px-3 py-2 text-[13px] font-medium transition-colors ${
                  active
                    ? 'bg-ink-primary text-white'
                    : 'text-ink-secondary hover:bg-bg-admin hover:text-ink-primary'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" strokeWidth={1.7} />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-subtle p-3 space-y-1">
        <Link
          href="/"
          className="flex items-center gap-3 rounded-md px-3 py-2 text-[13px] text-ink-secondary hover:bg-bg-admin hover:text-ink-primary transition-colors"
        >
          <ExternalLink className="h-4 w-4" strokeWidth={1.7} />
          View Storefront
        </Link>
        <div className="flex items-center justify-between px-3 py-2">
          <span className="truncate text-xs text-ink-secondary">
            {profile?.email || 'Admin Session'}
          </span>
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Sign out"
            className="cursor-pointer text-ink-secondary hover:text-sale"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open admin menu"
        className="fixed left-4 top-3 z-40 flex h-10 w-10 cursor-pointer items-center justify-center rounded-md border border-subtle bg-white shadow-sm lg:hidden"
      >
        <Menu className="h-5 w-5" />
      </button>

      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64">
        {navContent}
      </aside>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
          />
          <aside className="relative z-10 h-full w-64">{navContent}</aside>
        </div>
      )}
    </>
  );
}
