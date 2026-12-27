import React from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-6 text-center">
      <p className="label-tracked text-ink-secondary">404</p>
      <h1 className="mt-4 font-serif text-[48px] text-ink-primary lg:text-[64px]">
        Page not found
      </h1>
      <p className="mt-4 max-w-md text-sm text-ink-secondary">
        The object or page you are looking for may have moved or been archived.
      </p>
      <Link href="/" className="mt-8">
        <Button variant="primary" size="lg">
          Return Home
        </Button>
      </Link>
    </div>
  );
}
