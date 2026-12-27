# Sheikh's Market — Full-Stack E-Commerce Platform

Built with **Next.js 14 (App Router)**, **TypeScript**, **Tailwind CSS**, **Framer Motion**, **Supabase** (Auth, Postgres, Storage), and **Razorpay** payments.

## Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local` and fill in your credentials:
```bash
cp .env.example .env.local
```

Required variables:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `NEXT_PUBLIC_RAZORPAY_KEY_ID`
- `RAZORPAY_KEY_ID`
- `RAZORPAY_KEY_SECRET`
- `RAZORPAY_WEBHOOK_SECRET`
- `NEXT_PUBLIC_SITE_URL`

### 3. Set Up Supabase Database & Storage
Open your Supabase project's **SQL Editor** and run:
1. [`supabase/schema.sql`](./supabase/schema.sql) — creates all 25 tables, enums, indexes, RLS policies, triggers, and public/private storage buckets (`product-images`, `brand-assets`, `media-library`, `avatars`).
2. [`supabase/seed.sql`](./supabase/seed.sql) — populates sample categories, products with dual hover images, hero slides, coupons (`WELCOME10`, `FLAT500`), shipping methods, testimonials, and social posts.

To promote a signed-up user to Admin:
```sql
update public.profiles set role = 'admin' where email = 'you@example.com';
```

### 4. Configure Razorpay Webhooks
Point your Razorpay webhook (Test or Live mode) to:
```
https://your-domain.com/api/webhooks/razorpay
```
Subscribe to events: `payment.captured`, `order.paid`, `payment.failed`, `refund.processed`.

> **Note:** Until Supabase and Razorpay keys are configured in `.env.local`, the storefront renders in preview mode with curated sample data so you can inspect the full design system and interactions immediately.

### 5. Run Locally
```bash
npm run dev
```

Visit:
- Storefront: `http://localhost:3000`
- Admin Panel: `http://localhost:3000/admin`

### 6. Deploy to Vercel
Push to GitHub, import the repository in Vercel, add the environment variables from `.env.example`, and deploy.
