-- Supabase SQL Editor میں یہ مکمل SQL ایک مرتبہ چلائیں۔
create table if not exists public.archive_entries (
 id uuid primary key default gen_random_uuid(),
 kind text not null check (kind in ('article','genealogy','image')),
 title text not null,
 body text,
 date_text text,
 place text,
 source text,
 image_url text,
 status text not null default 'pending' check (status in ('pending','published','rejected')),
 created_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now()
);
alter table public.archive_entries enable row level security;
drop policy if exists "Public can read published archive" on public.archive_entries;
create policy "Public can read published archive" on public.archive_entries for select using (status='published');
drop policy if exists "Admins manage archive" on public.archive_entries;
create policy "Admins manage archive" on public.archive_entries for all
using (public.is_admin()) with check (public.is_admin());

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('archive-images','archive-images',true,10485760,array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
drop policy if exists "Public view archive images" on storage.objects;
create policy "Public view archive images" on storage.objects for select using (bucket_id='archive-images');
drop policy if exists "Admins upload archive images" on storage.objects;
create policy "Admins upload archive images" on storage.objects for insert
with check (bucket_id='archive-images' and public.is_admin());
drop policy if exists "Admins update archive images" on storage.objects;
create policy "Admins update archive images" on storage.objects for update
using (bucket_id='archive-images' and public.is_admin())
with check (bucket_id='archive-images' and public.is_admin());
drop policy if exists "Admins delete archive images" on storage.objects;
create policy "Admins delete archive images" on storage.objects for delete
using (bucket_id='archive-images' and public.is_admin());
