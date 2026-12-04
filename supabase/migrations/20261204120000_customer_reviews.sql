-- Real customer reviews.
--  * Only a signed-in buyer whose PAID order containing the piece was DELIVERED can write one (checked here, on the server).
--  * One review per buyer per piece. Text 10-1200 characters, 1-5 stars, up to 3 photos.
--  * Every review starts as 'pending' and is invisible to the public until the owner approves it.
--  * The public never reads the table: the website build reads approved reviews through public_reviews()
--    (no user ids, no e-mail, only first name + last initial) and publishes them as a static file.

create table if not exists public.product_reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  order_id uuid not null references public.orders(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  body text not null check (char_length(body) between 10 and 1200),
  photo_urls text[] not null default '{}' check (cardinality(photo_urls) <= 3),
  display_name text not null check (char_length(display_name) between 1 and 60),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(),
  moderated_at timestamptz,
  unique (user_id, product_id)
);
create index if not exists idx_product_reviews_status on public.product_reviews (status, created_at desc);
create index if not exists idx_product_reviews_product on public.product_reviews (product_id) where status = 'approved';

alter table public.product_reviews enable row level security;
revoke all on public.product_reviews from anon, authenticated;
grant select on public.product_reviews to authenticated;
grant update, delete on public.product_reviews to authenticated;

-- a buyer sees only their own reviews (to show "waiting for approval"); the owner sees and manages all
drop policy if exists reviews_select on public.product_reviews;
create policy reviews_select on public.product_reviews for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin_user());
drop policy if exists reviews_admin_update on public.product_reviews;
create policy reviews_admin_update on public.product_reviews for update to authenticated
  using (public.is_admin_user()) with check (public.is_admin_user());
drop policy if exists reviews_admin_delete on public.product_reviews;
create policy reviews_admin_delete on public.product_reviews for delete to authenticated
  using (public.is_admin_user());

create or replace function public.submit_product_review(
  p_product_id uuid, p_order_id uuid, p_rating int, p_body text, p_photos text[] default '{}'
) returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_uid uuid := (select auth.uid());
  v_name text; v_first text; v_last text; v_display text; v_body text := btrim(coalesce(p_body, ''));
  v_photos text[] := coalesce(p_photos, '{}'); v_url text; v_id uuid;
begin
  if v_uid is null then raise exception 'Please sign in to write a review.'; end if;
  if p_rating is null or p_rating < 1 or p_rating > 5 then raise exception 'Please choose 1 to 5 stars.'; end if;
  if char_length(v_body) < 10 or char_length(v_body) > 1200 then raise exception 'Please write between 10 and 1200 characters.'; end if;
  if cardinality(v_photos) > 3 then raise exception 'You can add up to 3 photos.'; end if;
  foreach v_url in array v_photos loop
    -- only photos this buyer uploaded into the review-photos bucket
    if v_url !~ ('^https://[^/]+/storage/v1/object/public/review-photos/' || v_uid::text || '/[A-Za-z0-9._-]+$') then
      raise exception 'One of the photos is not valid. Please upload it again.';
    end if;
  end loop;

  select o.customer_name into v_name
  from public.orders o
  join public.order_items i on i.order_id = o.id
  where o.id = p_order_id and o.user_id = v_uid and i.product_id = p_product_id
    and o.payment_status = 'paid' and o.delivery_status = 'delivered' and o.status is distinct from 'cancelled'
  limit 1;
  if not found then raise exception 'You can review a piece after it has been delivered to you.'; end if;

  if exists (select 1 from public.product_reviews where user_id = v_uid and product_id = p_product_id) then
    raise exception 'You have already reviewed this piece. Thank you!';
  end if;

  v_name := btrim(coalesce(v_name, ''));
  v_first := initcap(split_part(v_name, ' ', 1));
  v_last := nullif(btrim(regexp_replace(v_name, '^\S+\s*', '')), '');
  v_display := coalesce(nullif(v_first, ''), 'Customer') || case when v_last is not null then ' ' || upper(left(v_last, 1)) || '.' else '' end;

  insert into public.product_reviews (product_id, order_id, user_id, rating, body, photo_urls, display_name)
  values (p_product_id, p_order_id, v_uid, p_rating::smallint, v_body, v_photos, left(v_display, 60))
  returning id into v_id;
  return v_id;
end $$;

-- approved reviews only, safe columns only; used by the website build, never per visitor
create or replace function public.public_reviews()
returns table (id uuid, product_id uuid, rating smallint, body text, photo_urls text[], display_name text, created_at timestamptz)
language sql stable security definer set search_path = public, pg_temp as $$
  select r.id, r.product_id, r.rating, r.body, r.photo_urls, r.display_name, r.created_at
  from public.product_reviews r where r.status = 'approved' order by r.created_at desc limit 5000
$$;

create or replace function public.admin_moderate_review(p_id uuid, p_status text)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.is_admin_user() then raise exception 'permission denied'; end if;
  if p_status not in ('approved','rejected','pending') then raise exception 'invalid status'; end if;
  update public.product_reviews set status = p_status, moderated_at = now() where id = p_id;
end $$;

revoke all on function public.submit_product_review(uuid, uuid, int, text, text[]), public.public_reviews(), public.admin_moderate_review(uuid, text) from public;
grant execute on function public.submit_product_review(uuid, uuid, int, text, text[]) to authenticated;
grant execute on function public.public_reviews() to anon, authenticated, service_role;
revoke execute on function public.submit_product_review(uuid, uuid, int, text, text[]) from anon;
revoke execute on function public.admin_moderate_review(uuid, text) from anon;
grant execute on function public.admin_moderate_review(uuid, text) to authenticated;

-- review photos: public bucket (a review is public once approved), buyers can only write into their own folder
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('review-photos', 'review-photos', true, 5242880, array['image/webp','image/jpeg','image/png'])
on conflict (id) do nothing;

drop policy if exists review_photos_insert on storage.objects;
create policy review_photos_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'review-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists review_photos_delete on storage.objects;
create policy review_photos_delete on storage.objects for delete to authenticated
  using (bucket_id = 'review-photos' and ((storage.foldername(name))[1] = (select auth.uid())::text or public.is_admin_user()));
