'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Image from 'next/image';
import { Upload, Copy, Trash2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { formatFileSize, isSupabaseConfigured } from '@/lib/utils';
import { useToast } from '@/components/providers/ToastProvider';
import type { MediaAsset } from '@/types';

export default function AdminMediaPage() {
  const { showToast } = useToast();
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [uploading, setUploading] = useState(false);

  const load = useCallback(async () => {
    if (!isSupabaseConfigured()) return;
    const supabase = createClient();
    const { data } = await supabase
      .from('media')
      .select('*')
      .order('created_at', { ascending: false });
    setAssets((data || []) as MediaAsset[]);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    if (!isSupabaseConfigured()) {
      showToast('Connect Supabase Storage to upload media.', 'info');
      return;
    }
    setUploading(true);
    const supabase = createClient();
    for (const file of files) {
      const path = `${Date.now()}-${file.name.replace(/\s+/g, '-')}`;
      const { error } = await supabase.storage.from('media-library').upload(path, file);
      if (!error) {
        const { data } = supabase.storage.from('media-library').getPublicUrl(path);
        await supabase.from('media').insert({
          url: data.publicUrl,
          filename: file.name,
          size: file.size,
          mime_type: file.type,
        });
      }
    }
    setUploading(false);
    showToast('Media uploaded', 'success');
    load();
  };

  const handleDelete = async (id: string) => {
    if (!isSupabaseConfigured()) return;
    const supabase = createClient();
    await supabase.from('media').delete().eq('id', id);
    showToast('Asset deleted', 'info');
    load();
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="label-tracked text-ink-secondary">Assets</p>
        <h1 className="mt-1 font-serif text-3xl text-ink-primary">Media Library</h1>
      </div>

      <label className="card-surface flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-strong p-10 text-center hover:border-accent transition-colors">
        <Upload className="h-7 w-7 text-ink-secondary" />
        <p className="mt-3 text-sm font-medium text-ink-primary">
          {uploading ? 'Uploading assets...' : 'Drop images here or click to upload'}
        </p>
        <p className="mt-1 text-xs text-ink-secondary">Stored in Supabase bucket &ldquo;media-library&rdquo;</p>
        <input type="file" multiple accept="image/*" onChange={handleUpload} className="hidden" />
      </label>

      {assets.length === 0 ? (
        <p className="py-10 text-center text-sm text-ink-secondary">
          No media assets uploaded yet.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {assets.map((asset) => (
            <div key={asset.id} className="card-surface overflow-hidden rounded-lg">
              <div className="relative aspect-square bg-bg-secondary">
                <Image src={asset.url} alt={asset.filename} fill sizes="200px" className="object-cover" />
              </div>
              <div className="p-3">
                <p className="truncate text-xs font-medium text-ink-primary">{asset.filename}</p>
                <p className="text-[11px] text-ink-secondary">{formatFileSize(asset.size)}</p>
                <div className="mt-2 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(asset.url);
                      showToast('Public URL copied', 'success');
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 text-[11px] text-accent hover:underline"
                  >
                    <Copy className="h-3 w-3" /> Copy
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(asset.id)}
                    className="cursor-pointer text-ink-secondary hover:text-sale"
                    aria-label="Delete asset"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
