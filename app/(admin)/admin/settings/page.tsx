'use client';

import React, { useEffect, useState } from 'react';
import { Upload } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { isSupabaseConfigured } from '@/lib/utils';
import { DEFAULT_SITE_SETTINGS } from '@/lib/defaults';
import { useToast } from '@/components/providers/ToastProvider';
import { FloatingInput } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import type { SiteSettings } from '@/types';

export default function AdminSettingsPage() {
  const { showToast } = useToast();
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const supabase = createClient();
    supabase
      .from('site_settings')
      .select('*')
      .limit(1)
      .maybeSingle()
      .then(({ data }) => {
        if (data) setSettings(data as SiteSettings);
      });
  }, []);

  const uploadBrandAsset = async (
    file: File,
    field: 'logo_url' | 'logo_inverted_url' | 'favicon_url'
  ) => {
    if (!isSupabaseConfigured()) {
      showToast('Connect Supabase Storage to upload brand assets.', 'info');
      return;
    }
    const supabase = createClient();
    const path = `${field}-${Date.now()}-${file.name.replace(/\s+/g, '-')}`;
    const { error } = await supabase.storage.from('brand-assets').upload(path, file);
    if (error) {
      showToast(error.message, 'error');
      return;
    }
    const { data } = supabase.storage.from('brand-assets').getPublicUrl(path);
    setSettings((prev) => ({ ...prev, [field]: data.publicUrl }));
    showToast('Asset uploaded — save settings to apply.', 'success');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSupabaseConfigured()) {
      showToast('Connect Supabase to persist brand settings.', 'info');
      return;
    }
    setSaving(true);
    const supabase = createClient();
    const { id, ...payload } = settings;
    const { error } =
      id && id !== 'default'
        ? await supabase.from('site_settings').update(payload).eq('id', id)
        : await supabase.from('site_settings').insert(payload);

    setSaving(false);
    if (error) {
      showToast(error.message, 'error');
    } else {
      showToast('Brand & site settings updated', 'success');
    }
  };

  return (
    <form onSubmit={handleSave} className="max-w-4xl space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label-tracked text-ink-secondary">Storefront Configuration</p>
          <h1 className="mt-1 font-serif text-3xl text-ink-primary">Brand &amp; Settings</h1>
        </div>
        <Button type="submit" variant="primary" size="md" loading={saving}>
          Save Settings
        </Button>
      </div>

      {/* Identity */}
      <div className="card-surface space-y-5 rounded-lg p-6">
        <h2 className="font-serif text-xl">Brand Identity</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FloatingInput
            label="Site Name"
            value={settings.site_name}
            onChange={(e) => setSettings({ ...settings, site_name: e.target.value })}
          />
          <FloatingInput
            label="Tagline"
            value={settings.tagline}
            onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
          />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {(
            [
              { key: 'logo_url', label: 'Primary Logo (Light Bg)' },
              { key: 'logo_inverted_url', label: 'Inverted Logo (Dark Footer)' },
              { key: 'favicon_url', label: 'Favicon' },
            ] as const
          ).map((slot) => (
            <label
              key={slot.key}
              className="flex cursor-pointer flex-col items-center justify-center rounded-md border border-dashed border-strong bg-bg-admin p-4 text-center hover:border-accent"
            >
              <Upload className="h-5 w-5 text-ink-secondary" />
              <span className="mt-2 text-xs font-medium text-ink-primary">{slot.label}</span>
              {settings[slot.key] && (
                <span className="mt-1 text-[10px] text-success">Uploaded</span>
              )}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) uploadBrandAsset(file, slot.key);
                }}
              />
            </label>
          ))}
        </div>
      </div>

      {/* Contact & Currency */}
      <div className="card-surface space-y-5 rounded-lg p-6">
        <h2 className="font-serif text-xl">Contact, Currency &amp; Tax</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FloatingInput
            label="Contact Email"
            value={settings.contact_email}
            onChange={(e) => setSettings({ ...settings, contact_email: e.target.value })}
          />
          <FloatingInput
            label="Contact Phone"
            value={settings.contact_phone}
            onChange={(e) => setSettings({ ...settings, contact_phone: e.target.value })}
          />
          <div className="sm:col-span-2">
            <FloatingInput
              label="Business Address"
              value={settings.business_address}
              onChange={(e) => setSettings({ ...settings, business_address: e.target.value })}
            />
          </div>
          <FloatingInput
            label="Currency Code (INR, USD, EUR)"
            value={settings.currency_code}
            onChange={(e) => setSettings({ ...settings, currency_code: e.target.value })}
          />
          <FloatingInput
            label="Currency Symbol (₹, $, €)"
            value={settings.currency_symbol}
            onChange={(e) => setSettings({ ...settings, currency_symbol: e.target.value })}
          />
          <FloatingInput
            label="Tax Rate (%)"
            type="number"
            value={String(settings.tax_rate)}
            onChange={(e) => setSettings({ ...settings, tax_rate: Number(e.target.value) })}
          />
          <label className="flex cursor-pointer items-center gap-3 text-sm text-ink-primary">
            <input
              type="checkbox"
              checked={settings.tax_inclusive}
              onChange={(e) => setSettings({ ...settings, tax_inclusive: e.target.checked })}
              className="h-4 w-4 accent-accent"
            />
            Prices are tax-inclusive
          </label>
        </div>
      </div>

      {/* Announcement Bar */}
      <div className="card-surface space-y-5 rounded-lg p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-xl">Announcement Bar</h2>
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={settings.announcement_bar_active}
              onChange={(e) =>
                setSettings({ ...settings, announcement_bar_active: e.target.checked })
              }
              className="h-4 w-4 accent-accent"
            />
            Enabled
          </label>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FloatingInput
            label="Bar Text"
            value={settings.announcement_bar_text || ''}
            onChange={(e) => setSettings({ ...settings, announcement_bar_text: e.target.value })}
          />
          <FloatingInput
            label="Link URL"
            value={settings.announcement_bar_link || ''}
            onChange={(e) => setSettings({ ...settings, announcement_bar_link: e.target.value })}
          />
          <FloatingInput
            label="Background Color (hex)"
            value={settings.announcement_bar_color || '#1A1A1A'}
            onChange={(e) => setSettings({ ...settings, announcement_bar_color: e.target.value })}
          />
        </div>
      </div>

      {/* Social Links */}
      <div className="card-surface space-y-5 rounded-lg p-6">
        <h2 className="font-serif text-xl">Social Links</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FloatingInput
            label="Instagram URL"
            value={settings.social_instagram || ''}
            onChange={(e) => setSettings({ ...settings, social_instagram: e.target.value })}
          />
          <FloatingInput
            label="Facebook URL"
            value={settings.social_facebook || ''}
            onChange={(e) => setSettings({ ...settings, social_facebook: e.target.value })}
          />
          <FloatingInput
            label="Twitter / X URL"
            value={settings.social_twitter || ''}
            onChange={(e) => setSettings({ ...settings, social_twitter: e.target.value })}
          />
          <FloatingInput
            label="YouTube URL"
            value={settings.social_youtube || ''}
            onChange={(e) => setSettings({ ...settings, social_youtube: e.target.value })}
          />
        </div>
      </div>
    </form>
  );
}
