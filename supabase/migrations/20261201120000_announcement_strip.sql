-- Admin-controlled announcement strip under the header (the running line:
-- "Delivered across India · 7-day returns · Secure payments").
-- strip_items  = one message per line (empty = built-in defaults)
-- strip_scroll = 'false' to stop the running loop (empty/true = running)
create or replace function public.store_config_keys()
returns text[] language sql immutable
set search_path = public, pg_temp as $$
  select array[
    'legal_name','address','support_email','support_phone','support_hours',
    'whatsapp_number','grievance_name','grievance_email','grievance_phone','gstin',
    'website_url','map_url','instagram_url','facebook_url',
    'processing_time','delivery_estimate','return_shipping_rule','policy_effective_date',
    'shipping_fee','free_shipping_threshold','gift_wrap_fee',
    'scratch_enabled','scratch_min_order','store_pickup_enabled',
    'strip_items','strip_scroll'
  ]
$$;
