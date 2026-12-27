'use client';

import React, { useState } from 'react';
import { Mail, MapPin, Phone } from 'lucide-react';
import { useSiteSettings } from '@/components/providers/SiteSettingsProvider';
import { useToast } from '@/components/providers/ToastProvider';
import { FloatingInput, FloatingTextarea } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

export default function ContactPage() {
  const settings = useSiteSettings();
  const { showToast } = useToast();
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Could not send message', 'error');
      } else {
        showToast('Message received', 'success', 'Our concierge will reply within one business day.');
        setForm({ name: '', email: '', subject: '', message: '' });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-container px-6 py-16 lg:px-16 lg:py-24">
      <div className="grid grid-cols-1 gap-16 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <p className="label-tracked text-ink-secondary">Client Concierge</p>
          <h1 className="mt-3 font-serif text-[40px] text-ink-primary lg:text-[52px]">
            Get in touch
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-ink-secondary">
            Whether you have a question about sizing, order status, gifting, or trade inquiries, our studio team is here Monday to Saturday, 10am–7pm IST.
          </p>

          <div className="mt-10 space-y-6 text-sm">
            <div className="flex items-start gap-4">
              <Mail className="mt-0.5 h-4 w-4 text-accent" />
              <div>
                <p className="label-tracked text-ink-secondary">Email</p>
                <p className="mt-1 text-ink-primary">{settings.contact_email}</p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <Phone className="mt-0.5 h-4 w-4 text-accent" />
              <div>
                <p className="label-tracked text-ink-secondary">Telephone</p>
                <p className="mt-1 text-ink-primary">{settings.contact_phone}</p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <MapPin className="mt-0.5 h-4 w-4 text-accent" />
              <div>
                <p className="label-tracked text-ink-secondary">Flagship Studio</p>
                <p className="mt-1 text-ink-primary">{settings.business_address}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <form onSubmit={handleSubmit} className="card-surface space-y-5 p-8 sm:p-10">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FloatingInput
                label="Full name"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
              <FloatingInput
                label="Email address"
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
            <FloatingInput
              label="Subject"
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
            />
            <FloatingTextarea
              label="How can we assist you?"
              rows={5}
              required
              minLength={10}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
            />
            <Button type="submit" variant="primary" size="lg" fullWidth loading={loading}>
              Send Message
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
