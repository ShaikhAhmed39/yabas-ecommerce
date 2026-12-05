import { useEffect, useState } from 'react';
import { Check, Circle } from 'lucide-react';
import { JewelLoader } from '@/components/JewelLoader';
import { supabase } from '@/lib/supabase';
import { errorMessage } from '@/lib/api';
import { Card, Notice } from '@/components/admin/AdminUI';

interface Row {
  id: string; title: string; description: string | null; image_url: string | null; gallery_urls: string[] | null;
  dimensions: string | null; material_type: string | null; polish_finish: string | null; weight_grams: number | null;
  care_notes: string | null; plating: string | null; purity: string | null;
}

const has = (v: string | null | undefined) => Boolean(v && v.trim());

/** What Google and AI shopping tools look for on a product page. Every check is something only the owner can honestly fill in. */
export const CHECKS: { k: string; label: string; tip: string; ok: (r: Row) => boolean }[] = [
  { k: 'desc', label: 'Description of 150+ characters', tip: 'Write in your own words: how it looks, who and which occasion it suits, how it feels to wear.', ok: (r) => (r.description ?? '').trim().length >= 150 },
  { k: 'photos', label: '3 or more photos', tip: 'Front, a close-up of the work, and one worn or held in the hand to show real size.', ok: (r) => new Set([r.image_url, ...(r.gallery_urls ?? [])].filter(Boolean)).size >= 3 },
  { k: 'dimensions', label: 'Size / dimensions', tip: 'Length, width or drop in mm or inches.', ok: (r) => has(r.dimensions) },
  { k: 'weight', label: 'Weight in grams', tip: 'Also used for courier booking.', ok: (r) => Number(r.weight_grams) > 0 },
  { k: 'material', label: 'Material', tip: 'The base metal or material, as your supplier states it.', ok: (r) => has(r.material_type) },
  { k: 'finish', label: 'Finish', tip: 'For example 1-gram gold plated, matte, antique.', ok: (r) => has(r.polish_finish) },
  { k: 'plating', label: 'Plating or purity detail', tip: 'Only what you can prove. Leave it empty rather than guess.', ok: (r) => has(r.plating) || has(r.purity) },
  { k: 'care', label: 'Care notes for this piece', tip: 'How to store and clean this particular piece.', ok: (r) => has(r.care_notes) },
];

export function ListingQualityPanel() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      const { data, error } = await supabase.from('products')
        .select('id, title, description, image_url, gallery_urls, dimensions, material_type, polish_finish, weight_grams, care_notes, plating, purity');
      if (error) { setErr(errorMessage(error)); setRows([]); return; }
      setRows((data ?? []) as Row[]);
    })();
  }, []);

  if (!rows) return <div className="grid place-items-center py-16"><JewelLoader size={40} className="text-gold-600" label="Checking your listings" /></div>;

  const scored = rows.map((r) => ({ r, done: CHECKS.filter((c) => c.ok(r)).length })).sort((a, b) => a.done - b.done);
  const complete = scored.filter((s) => s.done === CHECKS.length).length;

  return (
    <div className="space-y-4">
      {err && <Notice kind="error">{err}</Notice>}
      <Card title="Listing quality">
        <p className="text-sm leading-6 text-ink/75">Google and AI shopping tools rank a page higher when it holds real, original details that other shops do not have. Copy-pasted supplier text and one photo rank poorly. Each piece below shows what is still missing. Fill these in under <b>Products</b>.</p>
        <p className="mt-2 text-sm leading-6 text-ink/75">Only write what is true. Do not claim waterproof, anti-tarnish or hypoallergenic unless you can prove it for that piece.</p>
        <p className="mt-3 text-[15px] font-medium">{complete} of {rows.length} pieces are complete.</p>
      </Card>
      {scored.map(({ r, done }) => (
        <Card key={r.id}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <b className="text-[15px]">{r.title}</b>
            <span className="text-sm text-ink/65">{done} of {CHECKS.length}</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-cream-300" role="progressbar" aria-valuemin={0} aria-valuemax={CHECKS.length} aria-valuenow={done} aria-label={`${r.title}: ${done} of ${CHECKS.length} done`}>
            <div className={`h-full rounded-full ${done === CHECKS.length ? 'bg-[#1B6E45]' : 'bg-gold-500'}`} style={{ width: `${(done / CHECKS.length) * 100}%` }} />
          </div>
          <ul className="mt-3 space-y-2">
            {CHECKS.map((c) => {
              const ok = c.ok(r);
              return (
                <li key={c.k} className="flex gap-2 text-sm">
                  {ok ? <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-[#1B6E45]" aria-hidden /> : <Circle className="mt-0.5 h-4 w-4 flex-shrink-0 text-gold-500" aria-hidden />}
                  <span className={ok ? 'text-ink/55' : 'text-ink'}>{c.label}{!ok && <span className="block text-[13px] text-ink/60">{c.tip}</span>}</span>
                </li>
              );
            })}
          </ul>
        </Card>
      ))}
    </div>
  );
}
