'use client';

import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { FloatingInput } from '@/components/ui/Input';
import { useToast } from '@/components/providers/ToastProvider';

export function NewsletterSection() {
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Subscription failed', 'error');
      } else {
        showToast('Welcome to the journal', 'success', 'Thank you for subscribing.');
        setEmail('');
      }
    } catch {
      showToast('Unable to subscribe right now', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="bg-bg-secondary py-24 lg:py-28">
      <div className="mx-auto max-w-2xl px-6 text-center">
        <p className="label-tracked text-ink-secondary">The Journal</p>
        <h2 className="mt-4 font-serif text-[36px] text-ink-primary lg:text-[44px]">
          Notes on craft & new releases
        </h2>
        <p className="mt-4 text-sm text-ink-secondary leading-relaxed">
          Receive quiet dispatches on seasonal editions, studio essays, and private archive invitations.
        </p>
        <form
          onSubmit={handleSubmit}
          className="mx-auto mt-10 flex max-w-lg flex-col gap-3 sm:flex-row"
        >
          <div className="flex-1">
            <FloatingInput
              label="Email address"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <Button type="submit" variant="primary" size="lg" loading={loading} className="sm:h-[58px]">
            Subscribe
            <ArrowRight className="h-4 w-4" />
          </Button>
        </form>
      </div>
    </section>
  );
}
