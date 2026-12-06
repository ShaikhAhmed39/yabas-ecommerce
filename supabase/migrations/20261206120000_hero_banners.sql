-- Clickable home-page banners (the big slider at the top of the home page).
-- Each banner = a finished picture (computer + phone version) and a page it opens when clicked.
-- Anyone may read ACTIVE banners (they are public by nature); only the owner can add, change or remove them.
create table if not exists public.hero_banners (
  id uuid primary key default gen_random_uuid(),
  sort_order int not null default 0,
  active boolean not null default true,
  desktop_url text not null check (desktop_url ~ '^https://'),
  mobile_url text check (mobile_url is null or mobile_url ~ '^https://'),
  alt text not null default '' check (char_length(alt) <= 200),
  link_url text not null default '/shop' check (char_length(link_url) <= 500 and (link_url ~ '^/[^/]' or link_url = '/' or link_url ~ '^https://')),
  created_at timestamptz not null default now()
);
create index if not exists idx_hero_banners_order on public.hero_banners (sort_order, created_at);

alter table public.hero_banners enable row level security;
revoke all on public.hero_banners from anon, authenticated;
grant select on public.hero_banners to anon, authenticated;
grant insert, update, delete on public.hero_banners to authenticated;

drop policy if exists hero_banners_public_read on public.hero_banners;
create policy hero_banners_public_read on public.hero_banners for select to anon, authenticated
  using (active or public.is_admin_user());
drop policy if exists hero_banners_admin_insert on public.hero_banners;
create policy hero_banners_admin_insert on public.hero_banners for insert to authenticated
  with check (public.is_admin_user());
drop policy if exists hero_banners_admin_update on public.hero_banners;
create policy hero_banners_admin_update on public.hero_banners for update to authenticated
  using (public.is_admin_user()) with check (public.is_admin_user());
drop policy if exists hero_banners_admin_delete on public.hero_banners;
create policy hero_banners_admin_delete on public.hero_banners for delete to authenticated
  using (public.is_admin_user());
