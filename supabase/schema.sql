-- ============================================================
-- Sheikh's Market Full-Stack E-Commerce Database Schema (Supabase)
-- Run this script in Supabase SQL Editor
-- ============================================================

-- Extensions
create extension if not exists "pgcrypto";

-- Enums
do $$ begin
  create type user_role as enum ('customer', 'admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type product_status as enum ('draft', 'active');
exception when duplicate_object then null; end $$;

do $$ begin
  create type payment_status as enum ('pending', 'paid', 'failed', 'refunded');
exception when duplicate_object then null; end $$;

do $$ begin
  create type fulfillment_status as enum ('pending', 'processing', 'shipped', 'delivered', 'cancelled');
exception when duplicate_object then null; end $$;

do $$ begin
  create type coupon_type as enum ('percentage', 'fixed');
exception when duplicate_object then null; end $$;

-- ============================================================
-- 1. PROFILES
-- ============================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text,
  phone text,
  avatar_url text,
  role user_role not null default 'customer',
  admin_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Helper function to avoid RLS recursion
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public, pg_temp
stable
as $$
  select auth.uid() is not null
    and exists (
      select 1
      from public.profiles
      where id = auth.uid()
        and role = 'admin'
    );
$$;

-- Auto-create profile on auth signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ============================================================
-- 2. SITE SETTINGS
-- ============================================================
create table if not exists public.site_settings (
  id uuid primary key default gen_random_uuid(),
  site_name text not null default 'Sheikh's Market',
  tagline text not null default 'Objects of enduring utility and quiet form.',
  logo_url text,
  logo_inverted_url text,
  favicon_url text,
  contact_email text not null default 'concierge@Sheikh's Market-store.com',
  contact_phone text not null default '+91 22 4000 1200',
  business_address text not null default '14 Ballard Estate, Fort, Mumbai 400001',
  currency_code text not null default 'INR',
  currency_symbol text not null default '₹',
  tax_rate numeric(5,2) not null default 18.00,
  tax_inclusive boolean not null default false,
  announcement_bar_active boolean not null default true,
  announcement_bar_text text default 'Complimentary express shipping on orders over ₹5,000',
  announcement_bar_link text default '/products',
  announcement_bar_color text default '#1A1A1A',
  social_instagram text default 'https://instagram.com',
  social_facebook text default 'https://facebook.com',
  social_twitter text default 'https://x.com',
  social_tiktok text,
  social_youtube text,
  updated_at timestamptz not null default now()
);

-- ============================================================
-- 3. SEO SETTINGS
-- ============================================================
create table if not exists public.seo_settings (
  id uuid primary key default gen_random_uuid(),
  meta_title_template text not null default '{Page Title} | {Site Name}',
  default_meta_description text not null default 'Discover thoughtfully crafted apparel, leather goods, home objects, and skincare designed for modern minimalism.',
  og_default_image_url text,
  ga_tracking_id text,
  fb_pixel_id text,
  search_console_meta text,
  robots_txt text not null default E'User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /account/\nDisallow: /checkout/',
  updated_at timestamptz not null default now()
);

-- ============================================================
-- 4. PAGE SEO
-- ============================================================
create table if not exists public.page_seo (
  id uuid primary key default gen_random_uuid(),
  page_slug text not null unique,
  meta_title text,
  meta_description text,
  og_image_url text
);

-- ============================================================
-- 5. CATEGORIES
-- ============================================================
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  image_url text,
  parent_id uuid references public.categories(id) on delete set null,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- ============================================================
-- 6. PRODUCTS
-- ============================================================
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  short_description text,
  description text,
  category_id uuid references public.categories(id) on delete set null,
  price numeric(12,2) not null check (price >= 0),
  sale_price numeric(12,2) check (sale_price is null or sale_price >= 0),
  sale_start timestamptz,
  sale_end timestamptz,
  sku text unique,
  stock_quantity int not null default 0,
  track_inventory boolean not null default true,
  allow_backorders boolean not null default false,
  status product_status not null default 'draft',
  meta_title text,
  meta_description text,
  og_image_url text,
  tags text[] not null default '{}',
  specifications jsonb not null default '{}'::jsonb,
  rating_avg numeric(3,2) not null default 0,
  rating_count int not null default 0,
  total_sold int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================
-- 7. PRODUCT IMAGES
-- ============================================================
create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  image_url text not null,
  sort_order int not null default 0,
  alt_text text
);

-- ============================================================
-- 8. PRODUCT OPTIONS
-- ============================================================
create table if not exists public.product_options (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  name text not null,
  sort_order int not null default 0
);

-- ============================================================
-- 9. PRODUCT OPTION VALUES
-- ============================================================
create table if not exists public.product_option_values (
  id uuid primary key default gen_random_uuid(),
  option_id uuid not null references public.product_options(id) on delete cascade,
  value text not null,
  hex_color text,
  sort_order int not null default 0
);

-- ============================================================
-- 10. PRODUCT VARIANTS
-- ============================================================
create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  sku text,
  price numeric(12,2),
  stock_quantity int not null default 0,
  option_values jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- ============================================================
-- 11. ADDRESSES
-- ============================================================
create table if not exists public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  full_name text not null,
  phone text not null,
  address_line1 text not null,
  address_line2 text,
  city text not null,
  state text not null,
  zip text not null,
  country text not null default 'India',
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

-- ============================================================
-- 12. ORDERS
-- ============================================================
create sequence if not exists public.order_number_seq start with 10001;

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id uuid references public.profiles(id) on delete set null,
  email text not null,
  shipping_address jsonb not null,
  billing_address jsonb not null,
  shipping_method text not null,
  shipping_cost numeric(12,2) not null default 0,
  subtotal numeric(12,2) not null default 0,
  discount_amount numeric(12,2) not null default 0,
  tax_amount numeric(12,2) not null default 0,
  total numeric(12,2) not null default 0,
  coupon_code text,
  payment_status payment_status not null default 'pending',
  fulfillment_status fulfillment_status not null default 'pending',
  razorpay_order_id text,
  razorpay_payment_id text,
  tracking_number text,
  tracking_carrier text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================
-- 13. ORDER ITEMS
-- ============================================================
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  variant_id uuid references public.product_variants(id) on delete set null,
  title text not null,
  image_url text,
  variant_info jsonb,
  quantity int not null check (quantity > 0),
  unit_price numeric(12,2) not null,
  line_total numeric(12,2) not null
);

-- ============================================================
-- 14. ORDER TIMELINE
-- ============================================================
create table if not exists public.order_timeline (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  status text not null,
  note text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ============================================================
-- 15. REVIEWS
-- ============================================================
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  author_name text,
  rating int not null check (rating between 1 and 5),
  title text,
  body text not null,
  is_verified boolean not null default false,
  created_at timestamptz not null default now()
);

-- ============================================================
-- 16. COUPONS
-- ============================================================
create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  type coupon_type not null default 'percentage',
  value numeric(12,2) not null check (value > 0),
  min_order_amount numeric(12,2) not null default 0,
  usage_limit int,
  per_customer_limit int,
  times_used int not null default 0,
  valid_from timestamptz,
  valid_to timestamptz,
  applicable_products uuid[] default '{}',
  applicable_categories uuid[] default '{}',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ============================================================
-- 17. SUBSCRIBERS
-- ============================================================
create table if not exists public.subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  created_at timestamptz not null default now()
);

-- ============================================================
-- 18. HERO SLIDES
-- ============================================================
create table if not exists public.hero_slides (
  id uuid primary key default gen_random_uuid(),
  image_url text not null,
  heading text not null,
  subheading text,
  cta_text text not null default 'Explore Collection',
  cta_link text not null default '/products',
  sort_order int not null default 0,
  is_active boolean not null default true
);

-- ============================================================
-- 19. WISHLIST
-- ============================================================
create table if not exists public.wishlist (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(user_id, product_id)
);

-- ============================================================
-- 20. MEDIA
-- ============================================================
create table if not exists public.media (
  id uuid primary key default gen_random_uuid(),
  url text not null,
  filename text not null,
  size bigint default 0,
  mime_type text,
  uploaded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ============================================================
-- 21. SUPPORTING STOREFRONT TABLES
-- ============================================================
create table if not exists public.shipping_methods (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  price numeric(12,2) not null default 0,
  estimated_delivery text not null,
  free_shipping_threshold numeric(12,2),
  is_active boolean not null default true,
  sort_order int not null default 0
);

create table if not exists public.promo_banners (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subtitle text,
  image_url text,
  cta_text text default 'Shop the Edit',
  cta_link text default '/products',
  start_date timestamptz,
  end_date timestamptz,
  background_color text default '#1A1A1A',
  is_active boolean not null default true
);

create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  author_name text not null,
  author_role text,
  rating int not null default 5 check (rating between 1 and 5),
  quote text not null,
  avatar_url text,
  is_active boolean not null default true,
  sort_order int not null default 0
);

create table if not exists public.social_posts (
  id uuid primary key default gen_random_uuid(),
  image_url text not null,
  caption text,
  post_url text,
  sort_order int not null default 0,
  is_active boolean not null default true
);

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  subject text,
  message text not null,
  status text not null default 'new',
  created_at timestamptz not null default now()
);

-- ============================================================
-- INDEXES
-- ============================================================
create index if not exists idx_products_category on public.products(category_id);
create index if not exists idx_products_status on public.products(status);
create index if not exists idx_products_slug on public.products(slug);
create index if not exists idx_products_created on public.products(created_at desc);
create index if not exists idx_products_total_sold on public.products(total_sold desc);
create index if not exists idx_product_images_product on public.product_images(product_id, sort_order);
create index if not exists idx_product_variants_product on public.product_variants(product_id);
create index if not exists idx_orders_user on public.orders(user_id);
create index if not exists idx_orders_created on public.orders(created_at desc);
create index if not exists idx_order_items_order on public.order_items(order_id);
create index if not exists idx_order_timeline_order on public.order_timeline(order_id, created_at);
create index if not exists idx_reviews_product on public.reviews(product_id, created_at desc);
create index if not exists idx_wishlist_user on public.wishlist(user_id);
create index if not exists idx_addresses_user on public.addresses(user_id);
create index if not exists idx_categories_parent on public.categories(parent_id);

-- ============================================================
-- TRIGGERS & FUNCTIONS
-- ============================================================
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at before update on public.profiles
  for each row execute procedure public.set_updated_at();

drop trigger if exists trg_site_settings_updated_at on public.site_settings;
create trigger trg_site_settings_updated_at before update on public.site_settings
  for each row execute procedure public.set_updated_at();

drop trigger if exists trg_seo_settings_updated_at on public.seo_settings;
create trigger trg_seo_settings_updated_at before update on public.seo_settings
  for each row execute procedure public.set_updated_at();

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at before update on public.products
  for each row execute procedure public.set_updated_at();

drop trigger if exists trg_orders_updated_at on public.orders;
create trigger trg_orders_updated_at before update on public.orders
  for each row execute procedure public.set_updated_at();

-- Auto-generate order_number
create or replace function public.generate_order_number()
returns trigger
language plpgsql
as $$
begin
  if new.order_number is null or new.order_number = '' then
    new.order_number := 'ORD-' || nextval('public.order_number_seq')::text;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_orders_number on public.orders;
create trigger trg_orders_number before insert on public.orders
  for each row execute procedure public.generate_order_number();

-- Increment coupon usage on order insert
create or replace function public.increment_coupon_usage()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.coupon_code is not null and new.coupon_code <> '' then
    update public.coupons
    set times_used = times_used + 1
    where upper(code) = upper(new.coupon_code);
  end if;
  return new;
end;
$$;

drop trigger if exists trg_orders_coupon_used on public.orders;
create trigger trg_orders_coupon_used after insert on public.orders
  for each row execute procedure public.increment_coupon_usage();

-- Decrement stock and increment total_sold on order_items insert
create or replace function public.handle_order_item_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.product_id is not null then
    update public.products
    set
      stock_quantity = case when track_inventory then greatest(0, stock_quantity - new.quantity) else stock_quantity end,
      total_sold = total_sold + new.quantity
    where id = new.product_id;
  end if;
  if new.variant_id is not null then
    update public.product_variants
    set stock_quantity = greatest(0, stock_quantity - new.quantity)
    where id = new.variant_id;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_order_items_stock on public.order_items;
create trigger trg_order_items_stock after insert on public.order_items
  for each row execute procedure public.handle_order_item_insert();

-- Update product rating cache on review changes
create or replace function public.recalculate_product_rating()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target_product_id uuid;
begin
  target_product_id := coalesce(new.product_id, old.product_id);
  update public.products
  set
    rating_avg = coalesce((select round(avg(rating)::numeric, 2) from public.reviews where product_id = target_product_id), 0),
    rating_count = (select count(*) from public.reviews where product_id = target_product_id)
  where id = target_product_id;
  return coalesce(new, old);
end;
$$;

drop trigger if exists trg_reviews_rating on public.reviews;
create trigger trg_reviews_rating after insert or update or delete on public.reviews
  for each row execute procedure public.recalculate_product_rating();

-- ============================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================
alter table public.profiles enable row level security;
alter table public.site_settings enable row level security;
alter table public.seo_settings enable row level security;
alter table public.page_seo enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.product_options enable row level security;
alter table public.product_option_values enable row level security;
alter table public.product_variants enable row level security;
alter table public.addresses enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_timeline enable row level security;
alter table public.reviews enable row level security;
alter table public.coupons enable row level security;
alter table public.subscribers enable row level security;
alter table public.hero_slides enable row level security;
alter table public.wishlist enable row level security;
alter table public.media enable row level security;
alter table public.shipping_methods enable row level security;
alter table public.promo_banners enable row level security;
alter table public.testimonials enable row level security;
alter table public.social_posts enable row level security;
alter table public.contact_messages enable row level security;

-- Profiles
create or replace function public.prevent_profile_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if session_user in ('postgres', 'supabase_admin')
     or auth.role() = 'service_role'
     or public.is_admin() then
    return new;
  end if;
  if new.role is distinct from old.role then
    raise exception 'Permission denied: you cannot change your account role.';
  end if;
  if new.admin_notes is distinct from old.admin_notes then
    raise exception 'Permission denied: you cannot modify admin notes.';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_prevent_profile_role_escalation on public.profiles;
create trigger trg_prevent_profile_role_escalation
  before update on public.profiles
  for each row execute procedure public.prevent_profile_role_escalation();

create policy "Users view own profile or admin" on public.profiles for select using (auth.uid() = id or public.is_admin());
create policy "Users update own profile" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);
create policy "Admins manage profiles" on public.profiles for all using (public.is_admin());

-- Public read, admin write tables
do $$ declare
  tbl text;
begin
  foreach tbl in array array[
    'site_settings', 'seo_settings', 'page_seo', 'categories',
    'product_images', 'product_options', 'product_option_values',
    'product_variants', 'hero_slides', 'shipping_methods',
    'promo_banners', 'testimonials', 'social_posts'
  ] loop
    execute format('drop policy if exists "Public read %s" on public.%I', tbl, tbl);
    execute format('create policy "Public read %s" on public.%I for select using (true)', tbl, tbl);
    execute format('drop policy if exists "Admin manage %s" on public.%I', tbl, tbl);
    execute format('create policy "Admin manage %s" on public.%I for all using (public.is_admin())', tbl, tbl);
  end loop;
end $$;

-- Products
create policy "Public read active products" on public.products for select using (status = 'active' or public.is_admin());
create policy "Admin manage products" on public.products for all using (public.is_admin());

-- Addresses
create policy "Users manage own addresses" on public.addresses for all using (auth.uid() = user_id or public.is_admin());

-- Orders
create policy "Users read own orders" on public.orders for select using (auth.uid() = user_id or public.is_admin());
create policy "Admin manage orders" on public.orders for all using (public.is_admin());

-- Order Items
create policy "Users read own order items" on public.order_items for select using (
  exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_admin()))
);
create policy "Admin manage order items" on public.order_items for all using (public.is_admin());

-- Order Timeline
create policy "Users read own order timeline" on public.order_timeline for select using (
  exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_admin()))
);
create policy "Admin manage order timeline" on public.order_timeline for all using (public.is_admin());

-- Reviews
create policy "Public read reviews" on public.reviews for select using (true);
create policy "Authenticated create reviews" on public.reviews for insert with check (auth.uid() = user_id);
create policy "Users update own reviews" on public.reviews for update using (auth.uid() = user_id or public.is_admin());
create policy "Users delete own reviews or admin" on public.reviews for delete using (auth.uid() = user_id or public.is_admin());

-- Coupons (admin only; validate customer codes server-side via /api/coupons/validate)
create policy "Admin read coupons" on public.coupons for select using (public.is_admin());
create policy "Admin manage coupons" on public.coupons for all using (public.is_admin());

-- Subscribers
create policy "Anyone can subscribe" on public.subscribers for insert with check (true);
create policy "Admin read subscribers" on public.subscribers for select using (public.is_admin());
create policy "Admin delete subscribers" on public.subscribers for delete using (public.is_admin());

-- Wishlist
create policy "Users manage own wishlist" on public.wishlist for all using (auth.uid() = user_id);

-- Media
create policy "Public read media" on public.media for select using (true);
create policy "Admin manage media" on public.media for all using (public.is_admin());

-- Contact messages
create policy "Anyone submit contact" on public.contact_messages for insert with check (true);
create policy "Admin manage contact" on public.contact_messages for all using (public.is_admin());

-- ============================================================
-- STORAGE BUCKETS
-- ============================================================
insert into storage.buckets (id, name, public)
values
  ('product-images', 'product-images', true),
  ('brand-assets', 'brand-assets', true),
  ('media-library', 'media-library', true),
  ('avatars', 'avatars', true)
on conflict (id) do nothing;

-- Storage policies
create policy "Public read product-images" on storage.objects for select using (bucket_id = 'product-images');
create policy "Admin write product-images" on storage.objects for all using (bucket_id = 'product-images' and public.is_admin());

create policy "Public read brand-assets" on storage.objects for select using (bucket_id = 'brand-assets');
create policy "Admin write brand-assets" on storage.objects for all using (bucket_id = 'brand-assets' and public.is_admin());

create policy "Public read media-library" on storage.objects for select using (bucket_id = 'media-library');
create policy "Admin write media-library" on storage.objects for all using (bucket_id = 'media-library' and public.is_admin());

create policy "Authenticated read own avatar or admin" on storage.objects for select using (bucket_id = 'avatars' and (auth.uid()::text = (storage.foldername(name))[1] or public.is_admin()));
create policy "Users write own avatar" on storage.objects for insert with check (bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "Users update own avatar" on storage.objects for update using (bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "Users delete own avatar" on storage.objects for delete using (bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1]);
