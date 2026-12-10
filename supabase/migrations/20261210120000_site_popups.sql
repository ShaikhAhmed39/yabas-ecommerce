-- Offer popups: one coupon popup and one free-gift popup, both editable by the owner in Admin -> Popups.
-- Anyone may read the ACTIVE ones (they are shown to every visitor anyway); only the owner can change them.
create table if not exists public.site_popups (
  kind text primary key check (kind in ('coupon', 'gift')),
  active boolean not null default false,
  delay_seconds int not null default 2 check (delay_seconds between 0 and 120),
  frequency text not null default 'once' check (frequency in ('once', 'daily', 'always')),
  eyebrow text not null default '' check (char_length(eyebrow) <= 40),
  heading text not null default '' check (char_length(heading) <= 80),
  message text not null default '' check (char_length(message) <= 300),
  small_print text not null default '' check (char_length(small_print) <= 200),
  coupon_code text check (coupon_code is null or coupon_code ~ '^[A-Z0-9_-]{3,32}$'),
  button_text text not null default 'SHOP NOW' check (char_length(button_text) <= 30),
  button_link text not null default '/shop' check (char_length(button_link) <= 500 and (button_link ~ '^/[^/]' or button_link = '/')),
  spend_over int check (spend_over is null or spend_over between 1 and 1000000),
  gift_name text not null default '' check (char_length(gift_name) <= 80),
  ends_on date,
  updated_at timestamptz not null default now()
);

alter table public.site_popups enable row level security;
revoke all on public.site_popups from anon, authenticated;
grant select on public.site_popups to anon, authenticated;
grant insert, update, delete on public.site_popups to authenticated;

drop policy if exists site_popups_public_read on public.site_popups;
create policy site_popups_public_read on public.site_popups for select to anon, authenticated
  using (active or public.is_admin_user());
drop policy if exists site_popups_admin_insert on public.site_popups;
create policy site_popups_admin_insert on public.site_popups for insert to authenticated with check (public.is_admin_user());
drop policy if exists site_popups_admin_update on public.site_popups;
create policy site_popups_admin_update on public.site_popups for update to authenticated
  using (public.is_admin_user()) with check (public.is_admin_user());
drop policy if exists site_popups_admin_delete on public.site_popups;
create policy site_popups_admin_delete on public.site_popups for delete to authenticated using (public.is_admin_user());

-- Both start switched OFF so nothing appears until the owner turns it on.
insert into public.site_popups (kind, active, delay_seconds, frequency, eyebrow, heading, message, small_print, button_text, button_link, spend_over, gift_name)
values
  ('coupon', false, 2, 'once', 'WELCOME OFFER', '', '', '', 'SHOP NOW', '/shop', null, ''),
  ('gift', false, 6, 'daily', 'FREE GIFT WITH YOUR ORDER', '', '', '', 'KEEP SHOPPING', '/shop', 2999, '')
on conflict (kind) do nothing;
