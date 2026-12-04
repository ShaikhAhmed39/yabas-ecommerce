import { useState } from 'react';
import { Camera, Star, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { errorMessage } from '@/lib/api';
import { compressImageToWebP } from '@/utils/imageCompress';
import { JewelLoader } from '@/components/JewelLoader';

const BUCKET = 'review-photos';
const TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

/** Review form for a delivered piece. The server re-checks that this buyer really received it. */
export function ReviewForm({ userId, orderId, productId, productTitle, onDone, onCancel }: {
  userId: string; orderId: string; productId: string; productTitle: string; onDone: () => void; onCancel: () => void;
}) {
  const [rating, setRating] = useState(0);
  const [body, setBody] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addFiles = (list: FileList | null) => {
    if (!list) return;
    const ok = [...list].filter((f) => TYPES.has(f.type) && f.size <= 10 * 1024 * 1024);
    if (ok.length < list.length) setError('Only JPEG, PNG or WebP photos up to 10 MB are accepted.');
    setFiles((cur) => [...cur, ...ok].slice(0, 3));
  };

  const submit = async () => {
    setError(null);
    if (rating < 1) { setError('Please choose 1 to 5 stars.'); return; }
    if (body.trim().length < 10) { setError('Please write at least 10 characters about the piece.'); return; }
    setBusy(true);
    try {
      const urls: string[] = [];
      for (const f of files) {
        const blob = await compressImageToWebP(f, 1400, 1400);
        const path = `${userId}/${crypto.randomUUID()}.webp`;
        const { error: upErr } = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: 'image/webp', cacheControl: '31536000', upsert: false });
        if (upErr) throw new Error('A photo could not be uploaded. Please try again.');
        urls.push(supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl);
      }
      const { error: rpcErr } = await supabase.rpc('submit_product_review', { p_product_id: productId, p_order_id: orderId, p_rating: rating, p_body: body.trim(), p_photos: urls });
      if (rpcErr) throw rpcErr;
      onDone();
    } catch (e) {
      setError(errorMessage(e, 'Could not send your review. Please try again.'));
    } finally { setBusy(false); }
  };

  return (
    <div className="mt-3 space-y-3 rounded-xl border border-gold-200 bg-gold-50/40 p-4">
      <p className="text-sm font-semibold text-onyx-300">Your review of {productTitle}</p>
      <div role="radiogroup" aria-label="Star rating" className="flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? 's' : ''}`} onClick={() => setRating(n)} className="grid h-11 w-11 place-items-center">
            <Star className={`h-7 w-7 ${n <= rating ? 'fill-gold-500 text-gold-500' : 'text-gold-500/50'}`} />
          </button>
        ))}
      </div>
      <textarea value={body} maxLength={1200} rows={4} onChange={(e) => setBody(e.target.value)} aria-label="Your review"
        placeholder="How does it look and feel? How is the finish, size and packing? Honest words help other buyers."
        className="w-full rounded-lg border border-cream-400 bg-white p-3 text-[16px] focus:border-onyx-300 focus:outline-none" />
      <div className="flex flex-wrap items-center gap-2">
        {files.map((f, i) => (
          <span key={`${f.name}-${i}`} className="relative">
            <img src={URL.createObjectURL(f)} alt="" className="h-16 w-16 rounded object-cover" />
            <button type="button" onClick={() => setFiles((c) => c.filter((_, j) => j !== i))} aria-label="Remove photo" className="absolute -right-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-onyx-300 text-white"><X className="h-3.5 w-3.5" /></button>
          </span>
        ))}
        {files.length < 3 && (
          <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-cream-400 bg-white px-4 text-sm text-onyx-300">
            <Camera className="h-4 w-4" aria-hidden />Add photo (up to 3)
            <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} />
          </label>
        )}
      </div>
      <p className="text-xs text-stone-500">Your first name and last initial are shown. We read every review before it appears.</p>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <div className="flex gap-2">
        <button type="button" onClick={() => void submit()} disabled={busy} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-onyx-300 px-5 text-sm font-medium text-white disabled:opacity-50">{busy ? <JewelLoader size={20} label="Sending" /> : null}Send review</button>
        <button type="button" onClick={onCancel} disabled={busy} className="min-h-11 rounded-lg border border-cream-400 bg-white px-4 text-sm text-onyx-300">Cancel</button>
      </div>
    </div>
  );
}
