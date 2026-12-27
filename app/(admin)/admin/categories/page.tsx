'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Image from 'next/image';
import { Plus, Trash2, Pencil } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { isSupabaseConfigured, slugify } from '@/lib/utils';
import { DEFAULT_CATEGORIES } from '@/lib/defaults';
import { useToast } from '@/components/providers/ToastProvider';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { FloatingInput } from '@/components/ui/Input';
import type { Category } from '@/types';

export default function AdminCategoriesPage() {
  const { showToast } = useToast();
  const [categories, setCategories] = useState<Category[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [form, setForm] = useState({
    id: '',
    name: '',
    slug: '',
    description: '',
    image_url: '',
    sort_order: '0',
  });

  const load = useCallback(async () => {
    if (!isSupabaseConfigured()) {
      setCategories(DEFAULT_CATEGORIES);
      return;
    }
    const supabase = createClient();
    const { data } = await supabase
      .from('categories')
      .select('*')
      .order('sort_order', { ascending: true });
    setCategories((data || []) as Category[]);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSupabaseConfigured()) {
      showToast('Connect Supabase to persist categories.', 'info');
      setModalOpen(false);
      return;
    }
    const supabase = createClient();
    const payload = {
      name: form.name,
      slug: form.slug || slugify(form.name),
      description: form.description || null,
      image_url: form.image_url || null,
      sort_order: Number(form.sort_order || 0),
    };
    const { error } = form.id
      ? await supabase.from('categories').update(payload).eq('id', form.id)
      : await supabase.from('categories').insert(payload);

    if (error) {
      showToast(error.message, 'error');
    } else {
      showToast('Category saved', 'success');
      setModalOpen(false);
      load();
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || !isSupabaseConfigured()) {
      setDeleteTarget(null);
      return;
    }
    const supabase = createClient();
    await supabase.from('categories').delete().eq('id', deleteTarget.id);
    showToast('Category deleted', 'success');
    setDeleteTarget(null);
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <p className="label-tracked text-ink-secondary">Taxonomy</p>
          <h1 className="mt-1 font-serif text-3xl text-ink-primary">Categories</h1>
        </div>
        <Button
          variant="primary"
          size="md"
          onClick={() => {
            setForm({ id: '', name: '', slug: '', description: '', image_url: '', sort_order: '0' });
            setModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" /> Add Category
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((cat) => (
          <div key={cat.id} className="card-surface overflow-hidden rounded-lg">
            <div className="relative h-36 bg-bg-secondary">
              {cat.image_url && (
                <Image src={cat.image_url} alt={cat.name} fill sizes="360px" className="object-cover" />
              )}
            </div>
            <div className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-serif text-lg text-ink-primary">{cat.name}</h3>
                  <p className="text-xs text-ink-secondary">/{cat.slug}</p>
                </div>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setForm({
                        id: cat.id,
                        name: cat.name,
                        slug: cat.slug,
                        description: cat.description || '',
                        image_url: cat.image_url || '',
                        sort_order: String(cat.sort_order),
                      });
                      setModalOpen(true);
                    }}
                    className="cursor-pointer rounded p-1.5 text-ink-secondary hover:bg-bg-admin"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(cat)}
                    className="cursor-pointer rounded p-1.5 text-ink-secondary hover:bg-red-50 hover:text-sale"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              {cat.description && (
                <p className="mt-2 text-xs text-ink-secondary line-clamp-2">{cat.description}</p>
              )}
            </div>
          </div>
        ))}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={form.id ? 'Edit Category' : 'Add Category'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <FloatingInput
            label="Category Name *"
            required
            value={form.name}
            onChange={(e) =>
              setForm({
                ...form,
                name: e.target.value,
                slug: form.id ? form.slug : slugify(e.target.value),
              })
            }
          />
          <FloatingInput
            label="Slug"
            value={form.slug}
            onChange={(e) => setForm({ ...form, slug: slugify(e.target.value) })}
          />
          <FloatingInput
            label="Description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
          <FloatingInput
            label="Image URL"
            value={form.image_url}
            onChange={(e) => setForm({ ...form, image_url: e.target.value })}
          />
          <FloatingInput
            label="Sort Order"
            type="number"
            value={form.sort_order}
            onChange={(e) => setForm({ ...form, sort_order: e.target.value })}
          />
          <Button type="submit" variant="primary" fullWidth>
            Save Category
          </Button>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Category"
        description={`Delete "${deleteTarget?.name}"? Products in this category will remain uncategorized.`}
      />
    </div>
  );
}
