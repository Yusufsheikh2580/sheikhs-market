'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import { Plus, Search, Pencil, Trash2, Upload } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { formatCurrency, isSupabaseConfigured, slugify } from '@/lib/utils';
import { DEFAULT_CATEGORIES, DEFAULT_PRODUCTS } from '@/lib/defaults';
import { useToast } from '@/components/providers/ToastProvider';
import { Button } from '@/components/ui/Button';
import { Badge, getOrderStatusTone } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { FloatingInput } from '@/components/ui/Input';
import type { Category, Product, ProductStatus } from '@/types';

const RichTextEditor = dynamic(
  () => import('@/components/admin/RichTextEditor').then((m) => m.RichTextEditor),
  { ssr: false }
);

interface ProductFormState {
  id?: string;
  title: string;
  slug: string;
  short_description: string;
  description: string;
  category_id: string;
  price: string;
  sale_price: string;
  sku: string;
  stock_quantity: string;
  track_inventory: boolean;
  allow_backorders: boolean;
  status: ProductStatus;
  tags: string;
  meta_title: string;
  meta_description: string;
  image_urls: string[];
}

const emptyForm: ProductFormState = {
  title: '',
  slug: '',
  short_description: '',
  description: '',
  category_id: '',
  price: '',
  sale_price: '',
  sku: '',
  stock_quantity: '10',
  track_inventory: true,
  allow_backorders: false,
  status: 'active',
  tags: '',
  meta_title: '',
  meta_description: '',
  image_urls: [],
};

export default function AdminProductsPage() {
  const { showToast } = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<ProductFormState>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  const loadData = useCallback(async () => {
    if (!isSupabaseConfigured()) {
      setProducts(DEFAULT_PRODUCTS);
      setCategories(DEFAULT_CATEGORIES);
      return;
    }
    const supabase = createClient();
    const [{ data: prods }, { data: cats }] = await Promise.all([
      supabase
        .from('products')
        .select('*, category:categories(*), images:product_images(*)')
        .order('created_at', { ascending: false }),
      supabase.from('categories').select('*').order('sort_order', { ascending: true }),
    ]);
    setProducts((prods || []) as Product[]);
    setCategories((cats || []) as Category[]);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        (p.sku || '').toLowerCase().includes(q) ||
        (p.category?.name || '').toLowerCase().includes(q)
    );
  }, [products, search]);

  const pageSize = 20;
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const openCreate = () => {
    setForm({ ...emptyForm, category_id: categories[0]?.id || '' });
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setForm({
      id: p.id,
      title: p.title,
      slug: p.slug,
      short_description: p.short_description || '',
      description: p.description || '',
      category_id: p.category_id || '',
      price: String(p.price),
      sale_price: p.sale_price !== null ? String(p.sale_price) : '',
      sku: p.sku || '',
      stock_quantity: String(p.stock_quantity),
      track_inventory: p.track_inventory,
      allow_backorders: p.allow_backorders,
      status: p.status,
      tags: (p.tags || []).join(', '),
      meta_title: p.meta_title || '',
      meta_description: p.meta_description || '',
      image_urls: (p.images || []).sort((a, b) => a.sort_order - b.sort_order).map((i) => i.image_url),
    });
    setModalOpen(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    if (!isSupabaseConfigured()) {
      showToast('Connect Supabase Storage to upload product images.', 'info');
      return;
    }
    setUploading(true);
    const supabase = createClient();
    const uploaded: string[] = [];
    for (const file of files.slice(0, 10 - form.image_urls.length)) {
      const path = `${Date.now()}-${file.name.replace(/\s+/g, '-')}`;
      const { error } = await supabase.storage.from('product-images').upload(path, file);
      if (!error) {
        const { data } = supabase.storage.from('product-images').getPublicUrl(path);
        uploaded.push(data.publicUrl);
      }
    }
    setForm((prev) => ({ ...prev, image_urls: [...prev.image_urls, ...uploaded] }));
    setUploading(false);
    showToast(`${uploaded.length} image(s) uploaded`, 'success');
  };

  const handleSave = async (statusOverride?: ProductStatus) => {
    if (!form.title.trim() || !form.price) {
      showToast('Product title and price are required.', 'error');
      return;
    }
    if (!isSupabaseConfigured()) {
      showToast('Connect Supabase to persist products.', 'info');
      setModalOpen(false);
      return;
    }

    setSaving(true);
    const supabase = createClient();
    const payload = {
      title: form.title.trim(),
      slug: form.slug.trim() || slugify(form.title),
      short_description: form.short_description.trim() || null,
      description: form.description || null,
      category_id: form.category_id || null,
      price: Number(form.price),
      sale_price: form.sale_price ? Number(form.sale_price) : null,
      sku: form.sku.trim() || null,
      stock_quantity: Number(form.stock_quantity || 0),
      track_inventory: form.track_inventory,
      allow_backorders: form.allow_backorders,
      status: statusOverride || form.status,
      tags: form.tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      meta_title: form.meta_title || null,
      meta_description: form.meta_description || null,
    };

    let productId = form.id;
    let err;

    if (productId) {
      const res = await supabase.from('products').update(payload).eq('id', productId);
      err = res.error;
    } else {
      const res = await supabase.from('products').insert(payload).select('id').single();
      err = res.error;
      productId = res.data?.id;
    }

    if (!err && productId) {
      await supabase.from('product_images').delete().eq('product_id', productId);
      if (form.image_urls.length > 0) {
        await supabase.from('product_images').insert(
          form.image_urls.map((url, idx) => ({
            product_id: productId!,
            image_url: url,
            sort_order: idx,
            alt_text: form.title,
          }))
        );
      }
    }

    setSaving(false);
    if (err) {
      showToast(err.message, 'error');
    } else {
      showToast(form.id ? 'Product updated' : 'Product created', 'success');
      setModalOpen(false);
      loadData();
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || !isSupabaseConfigured()) {
      setDeleteTarget(null);
      return;
    }
    const supabase = createClient();
    const { error } = await supabase.from('products').delete().eq('id', deleteTarget.id);
    if (error) {
      showToast(error.message, 'error');
    } else {
      showToast('Product deleted', 'success');
      loadData();
    }
    setDeleteTarget(null);
  };

  const handleBulkStatus = async (status: ProductStatus) => {
    if (!selectedIds.length || !isSupabaseConfigured()) return;
    const supabase = createClient();
    await supabase.from('products').update({ status }).in('id', selectedIds);
    setSelectedIds([]);
    showToast(`Updated ${selectedIds.length} products to ${status}`, 'success');
    loadData();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label-tracked text-ink-secondary">Catalog</p>
          <h1 className="mt-1 font-serif text-3xl text-ink-primary">Products</h1>
        </div>
        <Button variant="primary" size="md" onClick={openCreate}>
          <Plus className="h-4 w-4" /> Add Product
        </Button>
      </div>

      {/* Toolbar */}
      <div className="card-surface flex flex-wrap items-center justify-between gap-4 rounded-lg p-4">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-secondary" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search name, SKU, or category..."
            className="h-10 w-full rounded-md border border-strong bg-white pl-9 pr-3 text-sm focus:border-accent focus:outline-none"
          />
        </div>
        {selectedIds.length > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-ink-secondary">{selectedIds.length} selected</span>
            <Button variant="outline" size="sm" onClick={() => handleBulkStatus('active')}>
              Set Active
            </Button>
            <Button variant="outline" size="sm" onClick={() => handleBulkStatus('draft')}>
              Set Draft
            </Button>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="card-surface overflow-hidden rounded-lg">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-subtle bg-bg-admin text-[11px] uppercase tracking-[0.08em] text-ink-secondary">
              <tr>
                <th className="w-10 px-4 py-3">
                  <input
                    type="checkbox"
                    checked={paginated.length > 0 && selectedIds.length === paginated.length}
                    onChange={(e) =>
                      setSelectedIds(e.target.checked ? paginated.map((p) => p.id) : [])
                    }
                    className="accent-accent"
                  />
                </th>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">SKU</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {paginated.map((p) => (
                <tr key={p.id} className="hover:bg-bg-admin/50">
                  <td className="px-4 py-3">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(p.id)}
                      onChange={(e) =>
                        setSelectedIds((prev) =>
                          e.target.checked ? [...prev, p.id] : prev.filter((id) => id !== p.id)
                        )
                      }
                      className="accent-accent"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="relative h-12 w-10 shrink-0 overflow-hidden rounded bg-bg-secondary">
                        {p.images?.[0]?.image_url && (
                          <Image
                            src={p.images[0].image_url}
                            alt={p.title}
                            fill
                            sizes="40px"
                            className="object-cover"
                          />
                        )}
                      </div>
                      <span className="font-medium text-ink-primary">{p.title}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-ink-secondary">{p.sku || '—'}</td>
                  <td className="px-4 py-3 text-ink-secondary">{p.category?.name || '—'}</td>
                  <td className="px-4 py-3 font-medium">
                    {formatCurrency(Number(p.sale_price ?? p.price))}
                  </td>
                  <td className="px-4 py-3">
                    <span className={p.stock_quantity < 10 ? 'font-medium text-amber-700' : ''}>
                      {p.stock_quantity}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={getOrderStatusTone(p.status)}>{p.status}</Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        className="cursor-pointer rounded p-1.5 text-ink-secondary hover:bg-bg-admin hover:text-ink-primary"
                        aria-label="Edit"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(p)}
                        className="cursor-pointer rounded p-1.5 text-ink-secondary hover:bg-red-50 hover:text-sale"
                        aria-label="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={form.id ? 'Edit Product' : 'Add Product'}
        size="xl"
      >
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FloatingInput
              label="Product Title *"
              value={form.title}
              onChange={(e) =>
                setForm({
                  ...form,
                  title: e.target.value,
                  slug: form.id ? form.slug : slugify(e.target.value),
                })
              }
            />
            <FloatingInput
              label="URL Slug"
              value={form.slug}
              onChange={(e) => setForm({ ...form, slug: slugify(e.target.value) })}
            />
          </div>

          <FloatingInput
            label="Short Description"
            value={form.short_description}
            onChange={(e) => setForm({ ...form, short_description: e.target.value })}
          />

          <div>
            <label className="mb-2 block text-xs font-medium uppercase tracking-[0.08em] text-ink-secondary">
              Full Description
            </label>
            <RichTextEditor
              value={form.description}
              onChange={(html) => setForm((f) => ({ ...f, description: html }))}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <select
              value={form.category_id}
              onChange={(e) => setForm({ ...form, category_id: e.target.value })}
              className="h-[58px] rounded-md border border-strong bg-white px-4 text-sm focus:border-accent focus:outline-none"
            >
              <option value="">Select Category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <FloatingInput
              label="Regular Price *"
              type="number"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
            />
            <FloatingInput
              label="Sale Price (optional)"
              type="number"
              value={form.sale_price}
              onChange={(e) => setForm({ ...form, sale_price: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <FloatingInput
              label="SKU"
              value={form.sku}
              onChange={(e) => setForm({ ...form, sku: e.target.value })}
            />
            <FloatingInput
              label="Stock Quantity"
              type="number"
              value={form.stock_quantity}
              onChange={(e) => setForm({ ...form, stock_quantity: e.target.value })}
            />
            <FloatingInput
              label="Tags (comma separated)"
              value={form.tags}
              onChange={(e) => setForm({ ...form, tags: e.target.value })}
            />
          </div>

          {/* Media */}
          <div>
            <label className="mb-2 block text-xs font-medium uppercase tracking-[0.08em] text-ink-secondary">
              Product Images (First image = featured)
            </label>
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-md border-2 border-dashed border-strong bg-bg-admin p-6 text-center hover:border-accent transition-colors">
              <Upload className="h-6 w-6 text-ink-secondary" />
              <span className="mt-2 text-xs text-ink-secondary">
                {uploading ? 'Uploading to Supabase Storage...' : 'Click to upload up to 10 images'}
              </span>
              <input
                type="file"
                multiple
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
            </label>
            {form.image_urls.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-3">
                {form.image_urls.map((url, idx) => (
                  <div key={`${url}-${idx}`} className="relative h-20 w-16 overflow-hidden rounded border border-subtle">
                    <Image src={url} alt="" fill sizes="64px" className="object-cover" />
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          image_urls: prev.image_urls.filter((_, i) => i !== idx),
                        }))
                      }
                      className="absolute right-0.5 top-0.5 cursor-pointer rounded bg-black/70 px-1 text-[10px] text-white"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* SEO */}
          <div className="grid grid-cols-1 gap-4 border-t border-subtle pt-4 sm:grid-cols-2">
            <FloatingInput
              label="SEO Meta Title"
              value={form.meta_title}
              onChange={(e) => setForm({ ...form, meta_title: e.target.value })}
            />
            <FloatingInput
              label="SEO Meta Description"
              value={form.meta_description}
              onChange={(e) => setForm({ ...form, meta_description: e.target.value })}
            />
          </div>

          <div className="flex flex-wrap justify-end gap-3 border-t border-subtle pt-4">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="outline" loading={saving} onClick={() => handleSave('draft')}>
              Save as Draft
            </Button>
            <Button variant="primary" loading={saving} onClick={() => handleSave('active')}>
              Publish
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Product"
        description={`Are you sure you want to permanently remove "${deleteTarget?.title}"?`}
      />
    </div>
  );
}
