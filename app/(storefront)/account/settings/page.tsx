'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '@/components/providers/AuthProvider';
import { useToast } from '@/components/providers/ToastProvider';
import { createClient } from '@/lib/supabase/client';
import { isSupabaseConfigured } from '@/lib/utils';
import { FloatingInput } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

export default function AccountSettingsPage() {
  const { user, profile, refreshProfile } = useAuth();
  const { showToast } = useToast();
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '');
      setPhone(profile.phone || '');
    }
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isSupabaseConfigured()) {
      showToast('Sign in with Supabase configured to update profile.', 'info');
      return;
    }
    setSaving(true);
    const supabase = createClient();
    const { error } = await supabase
      .from('profiles')
      .update({ full_name: fullName, phone })
      .eq('id', user.id);

    if (newPassword.trim().length >= 6) {
      await supabase.auth.updateUser({ password: newPassword.trim() });
      setNewPassword('');
    }
    setSaving(false);

    if (error) {
      showToast(error.message, 'error');
    } else {
      await refreshProfile();
      showToast('Profile updated', 'success');
    }
  };

  return (
    <div className="max-w-xl space-y-6">
      <div>
        <p className="label-tracked text-ink-secondary">Preferences</p>
        <h1 className="mt-1 font-serif text-3xl text-ink-primary">Profile Settings</h1>
      </div>

      <form onSubmit={handleSave} className="card-surface space-y-5 p-8">
        <FloatingInput label="Full name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
        <FloatingInput label="Email" value={user?.email || ''} disabled />
        <FloatingInput label="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
        <div className="border-t border-subtle pt-5">
          <FloatingInput
            label="New password (leave blank to keep current)"
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
        </div>
        <Button type="submit" variant="primary" size="md" loading={saving}>
          Save Changes
        </Button>
      </form>
    </div>
  );
}
