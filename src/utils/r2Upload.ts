import { supabase } from '@/lib/supabase';
import { compressImageToWebP } from '@/utils/imageCompress';

type Presign = { photos: { url: string; uploads: { key: string; put_url: string }[] }[] };

/**
 * Sizes produced for every photo. Order matches the server's keys.
 * suffix in the file name, longest side in pixels, size goal in KB, lowest quality allowed, sharpen amount.
 * 'md' is the product page photo and 'sm' the shop grid; both are a little larger than before so they stay crisp on phones.
 */
const SIZES: { suffix: string; px: number; kb: number; minQ: number; sharpen: number }[] = [
  { suffix: '', px: 2000, kb: 650, minQ: 0.72, sharpen: 0.2 },
  { suffix: '-md', px: 1200, kb: 260, minQ: 0.7, sharpen: 0.3 },
  { suffix: '-sm', px: 560, kb: 70, minQ: 0.65, sharpen: 0.35 },
];

/**
 * Uploads one photo to Cloudflare R2 in three sizes and returns the public URL of the full-size copy.
 * Returns null when R2 is not set up yet (the caller then falls back to Supabase Storage).
 */
export async function uploadToR2(files: File[]): Promise<(string | null)[]> {
  const { data, error } = await supabase.functions.invoke('r2-sign-upload', { body: { action: 'presign', count: files.length } });
  if (error || !(data as Presign | null)?.photos?.length) return files.map(() => null);
  const { photos } = data as Presign;
  return Promise.all(files.map(async (file, i) => {
    const slot = photos[i];
    for (let s = 0; s < SIZES.length; s++) {
      const size = SIZES[s];
      const blob = await compressImageToWebP(file, size.px, size.px, 0.9, { targetBytes: size.kb * 1024, minQuality: size.minQ, sharpen: size.sharpen });
      const up = slot.uploads[s];
      const res = await fetch(up.put_url, { method: 'PUT', headers: { 'Content-Type': 'image/webp' }, body: blob });
      if (!res.ok) throw new Error('Photo upload to storage failed. Please try again.');
    }
    return slot.url;
  }));
}

/** Best-effort cleanup of photos removed from a product; failures are ignored (files are tiny). */
export async function deleteFromR2(urls: string[]): Promise<void> {
  if (!urls.length) return;
  try { await supabase.functions.invoke('r2-sign-upload', { body: { action: 'delete', urls } }); } catch { /* ignore */ }
}
