
'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { ShieldCheck, Sparkles } from 'lucide-react';

import { createClient } from '@/lib/supabase/client';
import { isSupabaseConfigured } from '@/lib/utils';
import { useToast } from '@/components/providers/ToastProvider';
import { Button } from '@/components/ui/Button';
import { FloatingInput } from '@/components/ui/Input';

export default function AuthPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isSupabaseConfigured()) {
      showToast(
        'Configure Supabase in .env.local to enable authentication.',
        'info'
      );
      return;
    }

    setLoading(true);
    const supabase = createClient();

    try {
      if (mode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) {
          showToast(error.message, 'error');
        } else {
          showToast('Welcome back', 'success');
          router.push('/account');
          router.refresh();
        }
      } else {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName },
          },
        });

        if (error) {
          showToast(error.message, 'error');
        } else {
          showToast(
            'Account created — check your email to confirm.',
            'success'
          );
          setMode('signin');
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleOAuth = async () => {
    if (!isSupabaseConfigured()) {
      showToast(
        'Configure Supabase in .env.local to enable Google OAuth.',
        'info'
      );
      return;
    }

    const supabase = createClient();

    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (error) {
      showToast(error.message, 'error');
    }
  };

  return (
    <div className="relative mx-auto flex min-h-[75vh] max-w-md flex-col justify-center px-5 py-16 sm:px-6 lg:py-24">
      <div className="absolute left-1/2 top-1/2 -z-10 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#C6AD87]/[0.04] blur-3xl" />

      <div className="mb-7 text-center">
        <Sparkles className="mx-auto h-7 w-7 text-accent" strokeWidth={1.3} />

        <p className="mt-4 text-[10px] uppercase tracking-[0.3em] text-accent">
          Sheikh&apos;s Market MEMBERSHIP
        </p>

        <h1 className="mt-3 font-serif text-3xl text-ink-primary sm:text-4xl">
          {mode === 'signin' ? 'Welcome Back' : 'Join the Studio'}
        </h1>

        <p className="mt-3 text-sm text-ink-secondary">
          {mode === 'signin'
            ? 'Your personal collection awaits.'
            : 'Create your account and discover the collection.'}
        </p>
      </div>

      <div className="card-surface p-7 sm:p-9">
        <div className="mb-8 flex border-b border-[#C6AD87]/20">
          {(['signin', 'signup'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setMode(tab)}
              className={`relative flex-1 cursor-pointer pb-4 text-xs font-medium uppercase tracking-[0.12em] transition-colors ${
                mode === tab
                  ? 'text-ink-primary'
                  : 'text-ink-secondary hover:text-ink-primary'
              }`}
            >
              {tab === 'signin' ? 'Sign In' : 'Create Account'}

              {mode === tab && (
                <motion.div
                  layoutId="auth-tab-indicator"
                  className="absolute inset-x-0 bottom-0 h-[2px] bg-accent"
                  transition={{ duration: 0.25 }}
                />
              )}
            </button>
          ))}
        </div>

        <h2 className="font-serif text-2xl text-ink-primary">
          {mode === 'signin' ? 'Sign in to continue' : 'Create your account'}
        </h2>

        <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
          {mode === 'signin'
            ? 'Access your orders, saved addresses, and wishlist.'
            : 'Enjoy a smoother shopping experience with your personal account.'}
        </p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-5">
          {mode === 'signup' && (
            <FloatingInput
              label="Full name"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          )}

          <FloatingInput
            label="Email address"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <FloatingInput
            label="Password"
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            loading={loading}
          >
            {mode === 'signin' ? 'Sign In' : 'Create Account'}
          </Button>
        </form>

        <div className="my-7 flex items-center gap-4 text-[10px] uppercase tracking-[0.15em] text-ink-secondary">
          <div className="h-px flex-1 bg-[#C6AD87]/20" />
          <span>Or continue with</span>
          <div className="h-px flex-1 bg-[#C6AD87]/20" />
        </div>

        <Button
          variant="outline"
          size="md"
          fullWidth
          onClick={handleGoogleOAuth}
        >
          Continue with Google
        </Button>

        <div className="mt-7 flex items-center justify-center gap-2 border-t border-white/10 pt-5 text-xs text-ink-secondary">
          <ShieldCheck className="h-4 w-4 text-accent" />
          Secure account authentication
        </div>
      </div>

      <p className="mt-7 text-center text-[10px] uppercase tracking-[0.2em] text-ink-secondary">
        Sheikh&apos;s Market — Objects of enduring utility
      </p>
    </div>
  );
}
