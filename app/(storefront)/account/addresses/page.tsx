
'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { MapPin, Plus, Trash2, Phone, Home } from 'lucide-react';

import { useAuth } from '@/components/providers/AuthProvider';
import { useToast } from '@/components/providers/ToastProvider';
import { createClient } from '@/lib/supabase/client';
import { isSupabaseConfigured } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { FloatingInput } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/EmptyState';
import type { Address } from '@/types';

const emptyAddr = {
  full_name: '',
  phone: '',
  address_line1: '',
  address_line2: '',
  city: '',
  state: '',
  zip: '',
  country: 'India',
  is_default: false,
};

export default function AddressesPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyAddr);
  const [saving, setSaving] = useState(false);

  const loadAddresses = useCallback(async () => {
    if (!user || !isSupabaseConfigured()) return;

    const supabase = createClient();

    const { data, error } = await supabase
      .from('addresses')
      .select('*')
      .eq('user_id', user.id)
      .order('is_default', { ascending: false });

    if (error) {
      showToast(error.message, 'error');
      return;
    }

    setAddresses((data || []) as Address[]);
  }, [user, showToast]);

  useEffect(() => {
    loadAddresses();
  }, [loadAddresses]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user || !isSupabaseConfigured()) {
      showToast('Sign in with Supabase configured to save addresses.', 'info');
      return;
    }

    setSaving(true);

    const supabase = createClient();

    const { error } = await supabase
      .from('addresses')
      .insert({ ...form, user_id: user.id });

    setSaving(false);

    if (error) {
      showToast(error.message, 'error');
    } else {
      showToast('Address saved successfully', 'success');
      setModalOpen(false);
      setForm(emptyAddr);
      loadAddresses();
    }
  };

  const handleDelete = async (id: string) => {
    if (!isSupabaseConfigured()) return;

    const supabase = createClient();

    const { error } = await supabase
      .from('addresses')
      .delete()
      .eq('id', id);

    if (error) {
      showToast(error.message, 'error');
      return;
    }

    showToast('Address removed', 'info');
    loadAddresses();
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#C6AD87]/20 pb-6">
        <div>
          <p className="label-tracked text-accent">
            Sheikh&apos;s Market / ADDRESS BOOK
          </p>

          <h1 className="mt-3 font-serif text-3xl text-ink-primary sm:text-4xl">
            Saved Addresses
          </h1>

          <p className="mt-2 text-sm text-ink-secondary">
            Manage your delivery destinations.
          </p>
        </div>

        <Button
          variant="primary"
          size="md"
          onClick={() => setModalOpen(true)}
        >
          <Plus className="h-4 w-4" />
          Add Address
        </Button>
      </div>

      {addresses.length === 0 ? (
        <EmptyState
          icon={<MapPin className="h-8 w-8" strokeWidth={1.4} />}
          title="No saved addresses"
          description="Save a delivery address for faster checkout."
          actionLabel="Add Address"
          onAction={() => setModalOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {addresses.map((addr) => (
            <div
              key={addr.id}
              className="card-surface flex flex-col justify-between p-6 transition-all duration-300 hover:border-[#C6AD87]/50"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center border border-[#C6AD87]/30 bg-[#29231C]">
                      <Home className="h-5 w-5 text-accent" />
                    </div>

                    <div>
                      <p className="font-medium text-ink-primary">
                        {addr.full_name}
                      </p>

                      <p className="mt-1 text-[10px] uppercase tracking-[0.12em] text-ink-secondary">
                        Delivery Address
                      </p>
                    </div>
                  </div>

                  {addr.is_default && (
                    <span className="border border-[#C6AD87]/40 bg-[#29231C] px-3 py-1 text-[10px] font-medium uppercase tracking-[0.1em] text-accent">
                      Default
                    </span>
                  )}
                </div>

                <div className="mt-6 space-y-2 text-sm leading-relaxed text-ink-secondary">
                  <p>{addr.address_line1}</p>

                  {addr.address_line2 && <p>{addr.address_line2}</p>}

                  <p>
                    {addr.city}, {addr.state} {addr.zip}
                  </p>

                  <p>{addr.country}</p>
                </div>

                <div className="mt-5 flex items-center gap-2 border-t border-white/10 pt-4 text-sm text-ink-secondary">
                  <Phone className="h-4 w-4 text-accent" />
                  {addr.phone}
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleDelete(addr.id)}
                className="mt-6 inline-flex items-center gap-2 self-start text-xs uppercase tracking-[0.1em] text-sale transition-colors hover:text-red-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove Address
              </button>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add New Address"
        size="md"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <p className="mb-5 text-sm text-ink-secondary">
            Enter your delivery details below.
          </p>

          <FloatingInput
            label="Full name"
            required
            value={form.full_name}
            onChange={(e) =>
              setForm({ ...form, full_name: e.target.value })
            }
          />

          <FloatingInput
            label="Phone"
            required
            value={form.phone}
            onChange={(e) =>
              setForm({ ...form, phone: e.target.value })
            }
          />

          <FloatingInput
            label="Address line 1"
            required
            value={form.address_line1}
            onChange={(e) =>
              setForm({ ...form, address_line1: e.target.value })
            }
          />

          <FloatingInput
            label="Address line 2"
            value={form.address_line2}
            onChange={(e) =>
              setForm({ ...form, address_line2: e.target.value })
            }
          />

          <div className="grid grid-cols-2 gap-3">
            <FloatingInput
              label="City"
              required
              value={form.city}
              onChange={(e) =>
                setForm({ ...form, city: e.target.value })
              }
            />

            <FloatingInput
              label="State"
              required
              value={form.state}
              onChange={(e) =>
                setForm({ ...form, state: e.target.value })
              }
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <FloatingInput
              label="PIN / ZIP"
              required
              value={form.zip}
              onChange={(e) =>
                setForm({ ...form, zip: e.target.value })
              }
            />

            <FloatingInput
              label="Country"
              required
              value={form.country}
              onChange={(e) =>
                setForm({ ...form, country: e.target.value })
              }
            />
          </div>

          <div className="border-t border-white/10 pt-4">
            <Button
              type="submit"
              variant="primary"
              fullWidth
              loading={saving}
            >
              Save Address
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
