import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { BANDS, SORTS, filterProducts, type Filters, type SortKey } from '@/lib/shopFilter';
import type { Product } from '@/types';

interface Props {
  open: boolean;
  onClose: () => void;
  products: Product[];
  categories: string[];
  occasions: string[];
  applied: Filters;
  onApply: (f: Filters) => void;
}

const chip = (on: boolean) =>
  `min-h-11 rounded-full border px-4 text-sm transition-colors ${on ? 'border-onyx-300 bg-onyx-300 text-gold-100' : 'border-gold-500/60 bg-white text-ink hover:bg-cream-200'}`;

/** Sort and filter in one panel: slides up on phones, centred on computers. Nothing changes until "Show pieces" is tapped. */
export function FilterSheet({ open, onClose, products, categories, occasions, applied, onApply }: Props) {
  const [d, setD] = useState<Filters>(applied);
  const [minText, setMinText] = useState('');
  const [maxText, setMaxText] = useState('');
  const closeBtn = useRef<HTMLButtonElement>(null);

  // every time it opens, start from what is applied now
  useEffect(() => {
    if (!open) return;
    setD(applied);
    setMinText(applied.min === null ? '' : String(applied.min));
    setMaxText(applied.max === null ? '' : String(applied.max));
    closeBtn.current?.focus();
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', key);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', key); document.body.style.overflow = prev; };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!open) return null;

  const setBand = (min: number | null, max: number | null) => { setD((x) => ({ ...x, min, max })); setMinText(min === null ? '' : String(min)); setMaxText(max === null ? '' : String(max)); };
  const typed = (v: string) => { const n = parseInt(v.replace(/\D/g, ''), 10); return Number.isFinite(n) ? n : null; };
  const count = filterProducts(products, d).length;
  const reset = () => { setBand(null, null); setD((x) => ({ ...x, category: 'All', inStock: false, sort: 'new', trending: false, occasion: '' })); };
  const head = 'mb-2 font-display text-[13px] uppercase tracking-[0.16em] text-onyx-300';

  return (
    <div className="fixed inset-0 z-[115] flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label="Sort and filter">
      <div className="absolute inset-0 bg-onyx-500/60" onClick={onClose} />
      <div className="relative flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl bg-white shadow-medium sm:rounded-2xl">
        <div className="flex items-center justify-between border-b border-gold-500/25 px-5 py-3">
          <h2 className="font-display text-lg tracking-[0.08em] text-onyx-300">Sort &amp; filter</h2>
          <button ref={closeBtn} type="button" onClick={onClose} aria-label="Close" className="grid h-11 w-11 place-items-center rounded-full [@media(hover:hover)]:hover:bg-black/5"><X className="h-5 w-5" /></button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-4">
          <section>
            <h3 className={head}>Sort by</h3>
            <div role="radiogroup" aria-label="Sort by" className="divide-y divide-gold-500/20 rounded-md border border-gold-500/30">
              {SORTS.map((s) => (
                <label key={s.v} className="flex min-h-12 cursor-pointer items-center justify-between gap-3 px-4 py-2 text-[15px] text-ink">
                  <span>{s.l}</span>
                  <input type="radio" name="sort" checked={d.sort === s.v} onChange={() => setD((x) => ({ ...x, sort: s.v as SortKey }))} className="h-5 w-5 accent-[#16130F]" />
                </label>
              ))}
            </div>
          </section>

          <section>
            <label className="flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-md border border-gold-500/30 px-4 text-[15px] text-ink">
              Trending pieces only
              <input type="checkbox" checked={d.trending} onChange={(e) => setD((x) => ({ ...x, trending: e.target.checked }))} className="h-5 w-5 accent-[#16130F]" />
            </label>
          </section>

          <section>
            <h3 className={head}>Category</h3>
            <div className="flex flex-wrap gap-2">
              {categories.map((c) => (
                <button key={c} type="button" aria-pressed={d.category === c} onClick={() => setD((x) => ({ ...x, category: c }))} className={chip(d.category === c)}>{c === 'All' ? 'All categories' : c}</button>
              ))}
            </div>
          </section>

          {occasions.length > 0 && (
            <section>
              <h3 className={head}>Occasion</h3>
              <div className="flex flex-wrap gap-2">
                <button type="button" aria-pressed={d.occasion === ''} onClick={() => setD((x) => ({ ...x, occasion: '' }))} className={chip(d.occasion === '')}>Any occasion</button>
                {occasions.map((o) => (
                  <button key={o} type="button" aria-pressed={d.occasion === o} onClick={() => setD((x) => ({ ...x, occasion: o }))} className={chip(d.occasion === o)}>{o}</button>
                ))}
              </div>
            </section>
          )}

          <section>
            <h3 className={head}>Price</h3>
            <div className="flex flex-wrap gap-2">
              {BANDS.map((b) => (
                <button key={b.l} type="button" aria-pressed={d.min === b.min && d.max === b.max} onClick={() => setBand(b.min, b.max)} className={chip(d.min === b.min && d.max === b.max)}>{b.l}</button>
              ))}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <label className="block text-sm text-ink/75">Lowest ₹
                <input inputMode="numeric" value={minText} onChange={(e) => { setMinText(e.target.value); setD((x) => ({ ...x, min: typed(e.target.value) })); }} placeholder="0" className="mt-1 h-12 w-full rounded-md border border-gold-500/50 bg-white px-3 text-base text-ink focus:border-gold-500 focus:outline-none" />
              </label>
              <label className="block text-sm text-ink/75">Highest ₹
                <input inputMode="numeric" value={maxText} onChange={(e) => { setMaxText(e.target.value); setD((x) => ({ ...x, max: typed(e.target.value) })); }} placeholder="Any" className="mt-1 h-12 w-full rounded-md border border-gold-500/50 bg-white px-3 text-base text-ink focus:border-gold-500 focus:outline-none" />
              </label>
            </div>
          </section>

          <section>
            <label className="flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-md border border-gold-500/30 px-4 text-[15px] text-ink">
              Show only pieces in stock
              <input type="checkbox" checked={d.inStock} onChange={(e) => setD((x) => ({ ...x, inStock: e.target.checked }))} className="h-5 w-5 accent-[#16130F]" />
            </label>
          </section>
        </div>

        <div className="flex gap-3 border-t border-gold-500/25 bg-white px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
          <button type="button" onClick={reset} className="min-h-12 rounded-md border border-onyx-300 px-5 text-sm text-onyx-300">Clear all</button>
          <button type="button" onClick={() => { onApply(d); onClose(); }} disabled={count === 0}
            className="min-h-12 flex-1 rounded-md bg-onyx-300 px-4 text-sm font-semibold tracking-[0.08em] text-gold-100 disabled:opacity-50">
            {count === 0 ? 'No pieces match' : `Show ${count} piece${count === 1 ? '' : 's'}`}
          </button>
        </div>
      </div>
    </div>
  );
}
