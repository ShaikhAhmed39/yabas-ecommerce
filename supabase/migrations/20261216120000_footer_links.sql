-- "Popular searches" links shown in the footer. The owner adds them in Admin -> Footer links:
-- a group heading (for example "For Women"), the words customers see, and where the link opens.
-- Anyone may read the ACTIVE links (they are on the public footer anyway); only the owner can change them.
create table if not exists public.footer_links (
  id uuid primary key default gen_random_uuid(),
  group_name text not null check (char_length(group_name) between 1 and 40),
  label text not null check (char_length(label) between 1 and 60),
  link_url text not null check (char_length(link_url) <= 500 and (link_url ~ '^/[^/]' or link_url = '/' or link_url ~ '^https://')),
  sort_order int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.footer_links enable row level security;
revoke all on public.footer_links from anon, authenticated;
grant select on public.footer_links to anon, authenticated;
grant insert, update, delete on public.footer_links to authenticated;

drop policy if exists footer_links_public_read on public.footer_links;
create policy footer_links_public_read on public.footer_links for select to anon, authenticated
  using (active or public.is_admin_user());
drop policy if exists footer_links_admin_insert on public.footer_links;
create policy footer_links_admin_insert on public.footer_links for insert to authenticated with check (public.is_admin_user());
drop policy if exists footer_links_admin_update on public.footer_links;
create policy footer_links_admin_update on public.footer_links for update to authenticated
  using (public.is_admin_user()) with check (public.is_admin_user());
drop policy if exists footer_links_admin_delete on public.footer_links;
create policy footer_links_admin_delete on public.footer_links for delete to authenticated using (public.is_admin_user());
