'use client';

import React, { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { isSupabaseConfigured } from '@/lib/utils';
import { DEFAULT_SEO_SETTINGS } from '@/lib/defaults';
import { useToast } from '@/components/providers/ToastProvider';
import { FloatingInput, FloatingTextarea } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import type { SeoSettings } from '@/types';

export default function AdminSeoPage() {
  const { showToast } = useToast();
  const [seo, setSeo] = useState<SeoSettings>(DEFAULT_SEO_SETTINGS);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const supabase = createClient();
    supabase
      .from('seo_settings')
      .select('*')
      .limit(1)
      .maybeSingle()
      .then(({ data }) => {
        if (data) setSeo(data as SeoSettings);
      });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSupabaseConfigured()) {
      showToast('Connect Supabase to persist SEO settings.', 'info');
      return;
    }
    setSaving(true);
    const supabase = createClient();
    const { id, ...payload } = seo;
    const { error } =
      id && id !== 'default'
        ? await supabase.from('seo_settings').update(payload).eq('id', id)
        : await supabase.from('seo_settings').insert(payload);
    setSaving(false);
    if (error) {
      showToast(error.message, 'error');
    } else {
      showToast('SEO settings updated', 'success');
    }
  };

  return (
    <form onSubmit={handleSave} className="max-w-3xl space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <p className="label-tracked text-ink-secondary">Search &amp; Analytics</p>
          <h1 className="mt-1 font-serif text-3xl text-ink-primary">SEO Management</h1>
        </div>
        <Button type="submit" variant="primary" size="md" loading={saving}>
          Save SEO Settings
        </Button>
      </div>

      <div className="card-surface space-y-5 rounded-lg p-6">
        <FloatingInput
          label="Meta Title Template"
          value={seo.meta_title_template}
          onChange={(e) => setSeo({ ...seo, meta_title_template: e.target.value })}
        />
        <FloatingTextarea
          label="Default Meta Description"
          rows={3}
          value={seo.default_meta_description}
          onChange={(e) => setSeo({ ...seo, default_meta_description: e.target.value })}
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FloatingInput
            label="Google Analytics (GA4 ID)"
            value={seo.ga_tracking_id || ''}
            onChange={(e) => setSeo({ ...seo, ga_tracking_id: e.target.value })}
          />
          <FloatingInput
            label="Facebook Pixel ID"
            value={seo.fb_pixel_id || ''}
            onChange={(e) => setSeo({ ...seo, fb_pixel_id: e.target.value })}
          />
        </div>
        <FloatingInput
          label="Google Search Console Verification Code"
          value={seo.search_console_meta || ''}
          onChange={(e) => setSeo({ ...seo, search_console_meta: e.target.value })}
        />
        <FloatingTextarea
          label="robots.txt"
          rows={5}
          value={seo.robots_txt}
          onChange={(e) => setSeo({ ...seo, robots_txt: e.target.value })}
        />
      </div>
    </form>
  );
}
