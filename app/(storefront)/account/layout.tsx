'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LayoutDashboard, Package, MapPin, Heart, Settings, LogOut } from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';

const ACCOUNT_NAV = [
  { href: '/account', label: 'Overview', icon: LayoutDashboard },
  { href: '/account/orders', label: 'Orders', icon: Package },
  { href: '/account/addresses', label: 'Addresses', icon: MapPin },
  { href: '/account/wishlist', label: 'Wishlist', icon: Heart },
  { href: '/account/settings', label: 'Settings', icon: Settings },
];

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { signOut, user } = useAuth();

  if (pathname === '/account/auth') {
    return <>{children}</>;
  }

  const handleLogout = async () => {
    await signOut();
    router.push('/');
  };

  return (
    <div className="mx-auto max-w-container px-6 py-12 lg:px-16 lg:py-16">
      <div className="flex flex-col gap-10 lg:flex-row">
        <aside className="lg:w-60 lg:shrink-0">
          <p className="label-tracked mb-4 text-ink-secondary">My Account</p>
          <nav className="no-scrollbar flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:gap-1">
            {ACCOUNT_NAV.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex shrink-0 items-center gap-3 rounded-md px-3.5 py-2.5 text-sm transition-colors ${
                    active
                      ? 'bg-ink-primary text-white'
                      : 'text-ink-secondary hover:bg-bg-secondary hover:text-ink-primary'
                  }`}
                >
                  <Icon className="h-4 w-4" strokeWidth={1.6} />
                  {item.label}
                </Link>
              );
            })}
            {user && (
              <button
                type="button"
                onClick={handleLogout}
                className="flex shrink-0 cursor-pointer items-center gap-3 rounded-md px-3.5 py-2.5 text-sm text-sale hover:bg-red-50 transition-colors"
              >
                <LogOut className="h-4 w-4" strokeWidth={1.6} />
                Sign Out
              </button>
            )}
          </nav>
        </aside>
        <div className="flex-1 min-w-0">{children}</div>
      </div>
    </div>
  );
}
