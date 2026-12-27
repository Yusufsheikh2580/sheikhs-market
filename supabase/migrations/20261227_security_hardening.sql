-- ============================================================
-- AL Sheikh's Security Hardening Migration (REVIEW BEFORE RUNNING)
-- File: supabase/migrations/20261227_security_hardening.sql
--
-- Purpose:
--   1. Tighten public.is_admin() search_path and null-check.
--   2. Prevent privilege escalation on public.profiles using a
--      BEFORE UPDATE trigger (with no self-referential RLS subquery).
--   3. Restrict public SELECT access on public.coupons to admins only.
--      Customer coupon validation runs server-side via /api/coupons/validate
--      using the SUPABASE_SERVICE_ROLE_KEY.
--   4. Replace the permissive `Public read avatars` storage.objects RLS
--      policy with owner/admin-scoped SELECT access.
--
-- IMPORTANT — AVATARS BUCKET VISIBILITY:
--   The `avatars` bucket remains `public = true` in storage.buckets for now.
--   This means direct public object URLs
--     (/storage/v1/object/public/avatars/<path>)
--   are STILL accessible to anyone who knows or guesses the exact URL.
--   This migration does NOT make avatar files fully private — it only
--   restricts RLS SELECT/listing queries on `storage.objects`.
--   To make avatars fully private later, set `public = false` on the bucket
--   and serve them via short-lived signed URLs.
--
-- Impact:
--   - Does NOT drop tables, alter column types, or delete any rows.
--   - Idempotent (`create or replace`, `drop ... if exists`).
--   - Safe to run on an existing database.
--   - After applying, direct non-admin `supabase.from('coupons').select(...)`
--     returns 0 rows (expected). Admin panel `/admin/coupons` continues to work.
-- ============================================================

-- 0. Harden public.is_admin() search_path and explicit auth.uid() check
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

-- 1. Prevent non-admin users from escalating `role` or editing `admin_notes`
--    Uses `session_user` (NOT `current_user`, which equals the function owner
--    inside a SECURITY DEFINER function) so direct SQL Editor / migration roles
--    (`postgres`, `supabase_admin`) work cleanly while PostgREST sessions
--    (`session_user = 'authenticator'`) cannot bypass protection.
--    No broad `auth.uid() IS NULL` bypass is used.
create or replace function public.prevent_profile_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  -- Allow trusted DB admin sessions (SQL Editor / migrations), PostgREST
  -- service_role backend requests, and existing authenticated admins.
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

-- Keep the UPDATE policy simple with NO self-referential query on public.profiles
-- (avoids potential infinite RLS recursion). The trigger above enforces column
-- immutability for `role` and `admin_notes`.
drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile"
  on public.profiles
  for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- 2. Restrict public read access to coupons (admins only; validate via server API)
drop policy if exists "Public read active coupons" on public.coupons;
drop policy if exists "Admin read coupons" on public.coupons;
create policy "Admin read coupons"
  on public.coupons
  for select
  using (public.is_admin());

-- 3. Restrict `storage.objects` SELECT policy for the `avatars` bucket
--    (NOTE: bucket itself remains `public = true`; see header warning above.)
drop policy if exists "Public read avatars" on storage.objects;
drop policy if exists "Authenticated read own avatar or admin" on storage.objects;
create policy "Authenticated read own avatar or admin"
  on storage.objects
  for select
  using (
    bucket_id = 'avatars'
    and (
      auth.uid()::text = (storage.foldername(name))[1]
      or public.is_admin()
    )
  );
