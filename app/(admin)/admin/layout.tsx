import React from 'react';
import { redirect } from 'next/navigation';
import { AdminSidebar } from '@/components/admin/AdminSidebar';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/utils';

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (isSupabaseConfigured()) {
    const supabase = createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      redirect('/account/auth?next=/admin');
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();

    if (profile?.role !== 'admin') {
      redirect('/');
    }
  }

  return (
    <div className="min-h-screen bg-bg-admin text-ink-primary">
      <AdminSidebar />
      <main className="lg:pl-64">
        <div className="mx-auto max-w-[1400px] px-4 py-8 pt-16 sm:px-8 lg:pt-8">
          {children}
        </div>
      </main>
    </div>
  );
}
