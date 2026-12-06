import { supabase } from '@/lib/supabase';

/**
 * The ONE place banner pictures are stored. Today: Cloudinary, using the same signed-upload function as the
 * old Home banner. To move to Cloudflare R2 later, change only the body of this function.
 */
export const uploadBannerImage = (file: File) => uploadMedia(file, 'image');
export const uploadBannerVideo = (file: File) => uploadMedia(file, 'video');

async function uploadMedia(file: File, kind: 'image' | 'video'): Promise<string> {
  const { data: s } = await supabase.auth.getSession();
  if (!s.session) throw new Error('Your session has expired. Sign in again.');
  const { data: signed, error } = await supabase.functions.invoke('cloudinary-sign-upload', { body: { resourceType: kind } });
  if (error) throw new Error(error.message || 'The upload service did not answer.');
  if (signed?.error) throw new Error(String(signed.error));
  if (!signed?.cloudName || !signed.apiKey || !signed.signature || !signed.timestamp || !signed.folder || !signed.publicId || !signed.uploadPreset || signed.resourceType !== kind) {
    throw new Error('The upload service returned incomplete data.');
  }
  const form = new FormData();
  form.append('file', file);
  form.append('api_key', signed.apiKey);
  form.append('timestamp', String(signed.timestamp));
  form.append('signature', signed.signature);
  form.append('folder', signed.folder);
  form.append('public_id', signed.publicId);
  form.append('upload_preset', signed.uploadPreset);
  form.append('overwrite', 'false');
  const res = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(signed.cloudName)}/${kind}/upload`, { method: 'POST', body: form });
  const out = await res.json().catch(() => null);
  if (!res.ok) throw new Error(out?.error?.message || 'Cloudinary rejected the upload.');
  if (typeof out?.secure_url !== 'string') throw new Error('Cloudinary did not return a picture link.');
  return out.secure_url as string;
}
