-- A banner can now be a short silent looping video (the picture is shown first and as a fallback).
alter table public.hero_banners add column if not exists video_url text check (video_url is null or video_url ~ '^https://');
