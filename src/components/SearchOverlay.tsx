import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, LayoutGrid, Search, X } from 'lucide-react';
import { useProducts } from '@/context/ProductsContext';
import { useTypedPlaceholder } from '@/lib/useTypedPlaceholder';
import { collectionHref, go, productHref, shopHref } from '@/lib/router';
import { imgVariant } from '@/utils/images';
import { formatINR } from '@/utils/format';

/** Full-screen search for phones: type to see matching pieces, or tap a popular search / collection. */
export function SearchOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { products } = useProducts();
  const catNames = useMemo(() => [...new Set(products.map((p) => p.category).filter(Boolean))].slice(0, 8) as string[], [products]);
  const [q, setQ] = useState('');
  const input = useRef<HTMLInputElement>(null);
  useTypedPlaceholder(input, catNames, 'placeholder');

  useEffect(() => {
    if (!open) return;
    setQ('');
    const t = setTimeout(() => input.current?.focus(), 50);
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { clearTimeout(t); document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [open, onClose]);

  // Categories ordered by how many pieces they hold, so the list stays meaningful as the catalogue grows.
  const categories = useMemo(() => {
    const n = new Map<string, number>();
    for (const p of products) if (p.category) n.set(p.category, (n.get(p.category) ?? 0) + 1);
    return [...n.entries()].sort((a, b) => b[1] - a[1]).map(([c]) => c);
  }, [products]);

  const term = q.trim().toLowerCase();
  const matches = term.length >= 2
    ? products.filter((p) => `${p.title} ${p.category}`.toLowerCase().includes(term)).slice(0, 8)
    : [];

  if (!open) return null;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    go(shopHref('All', q.trim()).slice(1));
    onClose();
  };
  const row = 'flex min-h-12 w-full items-center gap-4 px-5 py-2 text-left text-[16px] text-ink hover:bg-cream-200';

  return (
    <div className="fixed inset-0 z-[130] overflow-y-auto bg-white animate-fade-in" role="dialog" aria-modal="true" aria-label="Search">
      <form onSubmit={submit} role="search" className="sticky top-0 z-10 flex items-center gap-2 border-b border-cream-400 bg-white px-3 py-3">
        <button type="button" onClick={onClose} aria-label="Close search" className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink [@media(hover:hover)]:hover:bg-black/5"><ArrowLeft className="h-6 w-6" /></button>
        <div className="relative flex-1">
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            type="search"
            enterKeyHint="search"
            aria-label="Search jewellery"
            placeholder={`Search ${catNames[0] ?? 'jewellery'}…`}
            className="h-12 w-full rounded-xl border border-ink/25 bg-white pl-4 pr-11 text-[16px] text-ink placeholder:text-ink/50 focus:border-onyx-300 focus:outline-none focus:ring-2 focus:ring-gold-300/50 [&::-webkit-search-cancel-button]:hidden"
          />
          {q ? (
            <button type="button" onClick={() => { setQ(''); input.current?.focus(); }} aria-label="Clear search" className="absolute right-1 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center text-ink/70"><X className="h-5 w-5" /></button>
          ) : (
            <Search className="pointer-events-none absolute right-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-ink/60" aria-hidden />
          )}
        </div>
      </form>

      {matches.length > 0 ? (
        <ul className="py-2">
          {matches.map((p) => (
            <li key={p.id}>
              <a href={productHref(p)} onClick={onClose} className={row}>
                <img src={imgVariant(p.image_url, 'sm')} alt="" className="h-12 w-12 shrink-0 rounded object-cover" />
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-1 block">{p.title}</span>
                  <span className="block text-sm text-ink/65">{formatINR(p.selling_price)}</span>
                </span>
              </a>
            </li>
          ))}
          <li><button type="button" onClick={submit} className={`${row} font-medium underline underline-offset-2`}>See all results for “{q.trim()}”</button></li>
        </ul>
      ) : term.length >= 2 ? (
        <p className="px-5 py-8 text-center text-ink/70">No pieces found for “{q.trim()}”. Try another word, or browse a collection below.</p>
      ) : null}

      {categories.length > 0 && (
        <>
          <h2 className="px-5 pb-1 pt-6 text-[17px] text-ink/60">Popular searches</h2>
          <ul>
            {categories.slice(0, 4).map((c) => (
              <li key={c}>
                <a href={shopHref(c)} onClick={onClose} className={row}><Search className="h-5 w-5 shrink-0 text-ink/55" aria-hidden />{c}</a>
              </li>
            ))}
          </ul>
          <h2 className="px-5 pb-1 pt-6 text-[17px] text-ink/60">Popular collections</h2>
          <ul className="pb-10">
            {categories.slice(0, 5).map((c) => (
              <li key={c}>
                <a href={collectionHref(c)} onClick={onClose} className={row}><LayoutGrid className="h-6 w-6 shrink-0 text-gold-500" aria-hidden />{c} Collection</a>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
