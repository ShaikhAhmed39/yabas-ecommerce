import { useEffect, useMemo, useState } from 'react';
import { track } from '@/lib/analytics';
import { SlidersHorizontal, X } from 'lucide-react';
import { ProductCard } from '@/components/ProductCard';
import { FilterSheet } from '@/components/FilterSheet';
import { filterProducts, occasionList, priceLabel, SORTS, type SortKey } from '@/lib/shopFilter';
import { SkeletonCard } from '@/components/SkeletonCard';
import { Section, SectionHead } from '@/components/ornaments';
import { useProducts } from '@/context/ProductsContext';
import { go, shopHref, slugify } from '@/lib/router';
import { useStoreConfig } from '@/lib/storeConfig';
import { useSeo } from '@/lib/seo';
import { breadcrumbSchema, collectionFaqs, collectionSchema, faqSchema } from '@/lib/schema';
import { formatINR } from '@/utils/format';
import { buildTopics, topicsForCategory } from '@/lib/topics';

const PAGE = 12; // pieces shown at first; "Show more" adds another 12

export function ShopPage({ category: rawCategory, q }: { category: string; q: string }) {
  const { products, loading, error, refetch } = useProducts();
  const [sort, setSort] = useState<SortKey>('new');
  useEffect(() => { if (q) track('search', { search_term: q }); }, [q]);
  const [minP, setMinP] = useState<number | null>(null);
  const [maxP, setMaxP] = useState<number | null>(null);
  const [inStock, setInStock] = useState(false);
  const [trending, setTrending] = useState(false);
  const [occasion, setOccasion] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [shown, setShown] = useState(PAGE);

  const categories = useMemo(() => ['All', ...new Set(products.map((p) => p.category).filter(Boolean))], [products]);
  // the address holds a slug ("necklace"); find the real category name it stands for
  const category = useMemo(() => categories.find((c) => c !== 'All' && slugify(c) === slugify(rawCategory)) ?? 'All', [categories, rawCategory]);

  const occasions = useMemo(() => occasionList(products), [products]);
  const list = useMemo(() => filterProducts(products, { category, q, min: minP, max: maxP, inStock, sort, trending, occasion }), [products, category, q, sort, minP, maxP, inStock, trending, occasion]);

  // a new search or filter starts again from the first page
  useEffect(() => { setShown(PAGE); }, [category, q, sort, minP, maxP, inStock, trending, occasion]);

  const { config } = useStoreConfig();
  const inCategory = useMemo(() => products.filter((p) => category === 'All' || p.category === category), [products, category]);
  const faqs = useMemo(() => collectionFaqs(category, config), [category, config]);
  const moreTopics = useMemo(() => topicsForCategory(buildTopics(products, config), category), [products, config, category]);
  const label = category === 'All' ? 'Gold-Plated Jewellery' : `Gold-Plated ${category}`;
  const cheapest = inCategory.length ? Math.min(...inCategory.map((p) => p.selling_price)) : 0;
  const intro = inCategory.length
    ? `Shop ${inCategory.length} ${inCategory.length === 1 ? 'piece' : 'pieces'} of ${label.toLowerCase()} from Yaba's Imitation & Jewellery, Mira Road, Mumbai${cheapest > 0 ? `, starting at ${formatINR(cheapest)}` : ''}. Imitation jewellery with a 1-gram gold-plated finish, delivered across India.`
    : `${label} from Yaba's Imitation & Jewellery, Mira Road, Mumbai.`;
  const path = category === 'All' ? '/shop' : `/collections/${slugify(category)}`;
  useSeo(loading ? null : {
    title: `${label} Online in India`,
    description: intro.slice(0, 160),
    path,
    noindex: Boolean(q) || inCategory.length === 0,
    jsonLd: q || inCategory.length === 0 ? [] : [
      collectionSchema(label, path, intro, inCategory),
      breadcrumbSchema([{ name: 'Home', path: '/' }, ...(category === 'All' ? [{ name: 'Shop', path: '/shop' }] : [{ name: category, path }])]),
      faqSchema(faqs),
    ],
  });

  const priceOn = minP !== null || maxP !== null;
  const activeFilters = (priceOn ? 1 : 0) + (inStock ? 1 : 0) + (sort !== 'new' ? 1 : 0) + (trending ? 1 : 0) + (occasion ? 1 : 0);
  const applyFilters = (f: { category: string; min: number | null; max: number | null; inStock: boolean; sort: SortKey; trending: boolean; occasion: string }) => {
    setSort(f.sort); setMinP(f.min); setMaxP(f.max); setInStock(f.inStock); setTrending(f.trending); setOccasion(f.occasion);
    if (f.category !== category) go(shopHref(f.category, q).slice(1));
  };
  const sortLabel = SORTS.find((x) => x.v === sort)?.l ?? '';
  const pill = 'inline-flex min-h-10 items-center gap-1 rounded-full border border-onyx-300 bg-cream-50 px-3 text-sm text-onyx-300';

  return (
    <div className="pb-6">
      {/* No coloured strip. All jewellery: no visible title (the h1 stays for Google and screen readers). One category or a search: a plain black title on the page. */}
      {category === 'All' && !q ? (
        <h1 className="sr-only">{label}</h1>
      ) : (
        <h1 className="px-5 pt-8 text-center font-display text-2xl tracking-[0.08em] text-ink sm:text-4xl">{q ? `“${q}”` : category}</h1>
      )}

      <Section className="pt-6">
        <div role="tablist" aria-label="Categories" className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide sm:flex-wrap sm:justify-center">
          {categories.map((c) => (
            <button key={c} role="tab" aria-selected={category === c} onClick={() => go(shopHref(c, q).slice(1))}
              className={`min-h-10 flex-shrink-0 rounded-full border px-5 font-display text-xs tracking-[0.06em] transition-colors ${category === c ? 'border-onyx-300 bg-onyx-300 text-gold-200' : 'border-gold-500 bg-cream-50 text-onyx-300 hover:bg-cream-200'}`}>{c}</button>
          ))}
        </div>

        <div className="mt-4 flex items-center justify-between gap-3 border-y border-gold-500/25 py-3">
          <p className="text-sm text-ink/70" aria-live="polite">{loading ? 'Loading…' : `${list.length} piece${list.length === 1 ? '' : 's'}`}</p>
          <button onClick={() => setFiltersOpen((v) => !v)} aria-haspopup="dialog" className="inline-flex min-h-10 items-center gap-2 rounded border border-onyx-300 px-4 text-sm text-onyx-300">
            <SlidersHorizontal className="h-4 w-4" aria-hidden /> Sort &amp; filter{activeFilters > 0 && <span className="grid h-5 w-5 place-items-center rounded-full bg-onyx-300 text-[11px] text-white">{activeFilters}</span>}
          </button>
        </div>
        {(activeFilters > 0 || q) && (
          <div className="flex flex-wrap gap-2 border-b border-gold-500/25 py-3" aria-label="Applied filters">
            {q && <button type="button" className={pill} onClick={() => go(shopHref(category).slice(1))}>Search: {q}<X className="h-3.5 w-3.5" aria-label="Remove" /></button>}
            {trending && <button type="button" className={pill} onClick={() => setTrending(false)}>Trending<X className="h-3.5 w-3.5" aria-label="Remove" /></button>}
            {occasion && <button type="button" className={pill} onClick={() => setOccasion('')}>{occasion}<X className="h-3.5 w-3.5" aria-label="Remove" /></button>}
            {sort !== 'new' && <button type="button" className={pill} onClick={() => setSort('new')}>{sortLabel}<X className="h-3.5 w-3.5" aria-label="Remove" /></button>}
            {priceOn && <button type="button" className={pill} onClick={() => { setMinP(null); setMaxP(null); }}>{priceLabel(minP, maxP)}<X className="h-3.5 w-3.5" aria-label="Remove" /></button>}
            {inStock && <button type="button" className={pill} onClick={() => setInStock(false)}>In stock<X className="h-3.5 w-3.5" aria-label="Remove" /></button>}
          </div>
        )}
        <FilterSheet open={filtersOpen} onClose={() => setFiltersOpen(false)} products={products} categories={categories} occasions={occasions} applied={{ category, q, min: minP, max: maxP, inStock, sort, trending, occasion }} onApply={applyFilters} />

        {error && <div role="alert" className="py-12 text-center"><p>{error}</p><button onClick={() => void refetch()} className="mt-4 min-h-11 rounded border border-onyx-300 px-6 text-sm text-onyx-300">Try again</button></div>}

        {loading ? (
          <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">{Array.from({ length: 8 }).map((_, i) => <SkeletonCard key={i} />)}</div>
        ) : list.length === 0 && !error ? (
          <div className="py-16 text-center">
            <SectionHead title="Nothing found" sub="Try another category, remove a filter or search for something simpler." />
            <button onClick={() => { setMinP(null); setMaxP(null); setSort('new'); setInStock(false); setTrending(false); setOccasion(''); go('/shop'); }} className="min-h-11 rounded bg-onyx-300 px-8 font-display text-xs tracking-[0.12em] text-gold-200">CLEAR EVERYTHING</button>
          </div>
        ) : (
          <>
            <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">
              {list.slice(0, shown).map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
            </div>
            {list.length > shown && (
              <div className="mt-8 text-center">
                <p className="mb-3 text-sm text-ink/65">Showing {shown} of {list.length} pieces</p>
                <button onClick={() => setShown((n) => n + PAGE)} className="min-h-12 rounded border-2 border-onyx-300 px-10 font-display text-xs tracking-[0.14em] text-onyx-300 hover:bg-onyx-300 hover:text-gold-100">SHOW MORE</button>
              </div>
            )}
          </>
        )}
      </Section>

      {!q && !loading && moreTopics.length > 0 && (
        <Section className="mt-10">
          <h2 className="font-display text-lg tracking-[0.06em] text-onyx-300">More ways to shop</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {moreTopics.map((t) => <li key={t.path}><a href={t.path} className="inline-flex min-h-11 items-center rounded-full border border-gold-500/60 px-4 text-sm text-onyx-300 hover:bg-cream-200">{t.title}</a></li>)}
          </ul>
        </Section>
      )}

      {!q && !loading && inCategory.length > 0 && (
        <Section className="mt-12">
          <p className="mx-auto mb-8 max-w-3xl text-sm leading-6 text-ink/60">{intro}</p>
          <section aria-labelledby="faq-h" className="mx-auto max-w-3xl">
            <h2 id="faq-h" className="font-display text-xl tracking-[0.08em] text-onyx-300">Questions buyers ask about {category === 'All' ? 'our jewellery' : category.toLowerCase()}</h2>
            <div className="mt-4 divide-y divide-gold-500/25 border-y border-gold-500/25">
              {faqs.map((f) => (
                <details key={f.q} className="group py-4">
                  <summary className="cursor-pointer font-display text-[15px] tracking-wide text-onyx-300"><h3 className="inline">{f.q}</h3></summary>
                  <p className="mt-2 text-[15px] leading-7 text-ink/85">{f.a}</p>
                </details>
              ))}
            </div>
          </section>
        </Section>
      )}
    </div>
  );
}
