import { useMemo, useState } from 'react';
import { Gift, SlidersHorizontal, ShieldCheck, RotateCcw, Truck, Lock, MapPin, Phone } from 'lucide-react';
import { Hero } from '@/components/Hero';
import { FilterSheet } from '@/components/FilterSheet';
import { filterProducts, occasionList, type Filters } from '@/lib/shopFilter';
import { ProductCard } from '@/components/ProductCard';
import { TrendingSlider } from '@/components/TrendingSlider';
import { SkeletonCard } from '@/components/SkeletonCard';
import { About } from '@/components/About';
import { OrnDivider, Section, SectionHead } from '@/components/ornaments';
import { useProducts } from '@/context/ProductsContext';
import { useStoreConfig } from '@/lib/storeConfig';
import { useSeo } from '@/lib/seo';
import { collectionFaqs, faqSchema, organizationSchema } from '@/lib/schema';
import { SHOP_DEFAULTS } from '@/lib/policies';
import { shopHref } from '@/lib/router';
import { formatINR } from '@/utils/format';

export function HomePage() {
  const { products, loading, error, refetch } = useProducts();
  const { config, num } = useStoreConfig();
  const faqs = useMemo(() => collectionFaqs('All', config), [config]);
  useSeo({
    title: "Yaba's Imitation & Jewellery | Gold-Plated Necklaces, Bangles & Bridal Sets, Mumbai",
    description: "Gold-plated (1 gram gold) necklaces, bangles, earrings and bridal sets from Mira Road, Mumbai. Imitation jewellery for weddings, festivals and daily wear, delivered across India.",
    path: '/',
    jsonLd: [...organizationSchema(config), faqSchema(faqs)],
  });

  const trending = useMemo(() => {
    const inStock = products.filter((p) => p.stock > 0);
    const f = inStock.filter((p) => p.is_featured);
    return (f.length >= 2 ? f : inStock).slice(0, 10);
  }, [products]);
  // all pieces under the trending row, with one filter button (category, occasion, trending, price, sort)
  const NONE: Filters = { category: 'All', q: '', min: null, max: null, inStock: false, sort: 'new', trending: false, occasion: '' };
  const [filters, setFilters] = useState<Filters>(NONE);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [shown, setShown] = useState(12);
  const categories = useMemo(() => ['All', ...new Set(products.map((p) => p.category).filter(Boolean))], [products]);
  const occasions = useMemo(() => occasionList(products), [products]);
  const list = useMemo(() => filterProducts(products, filters), [products, filters]);
  const activeFilters = (filters.category !== 'All' ? 1 : 0) + (filters.occasion ? 1 : 0) + (filters.trending ? 1 : 0) + (filters.min !== null || filters.max !== null ? 1 : 0) + (filters.inStock ? 1 : 0) + (filters.sort !== 'new' ? 1 : 0);
  const freeOver = num('free_shipping_threshold');
  const customStrip = (config.strip_items ?? '').split('\n').map((l) => l.trim()).filter(Boolean);
  const stripItems = customStrip.length > 0 ? customStrip : [
    freeOver > 0 ? `Free delivery over ${formatINR(freeOver)}` : 'Delivered across India',
    '7-day returns',
    'Secure payments',
  ];

  return (
    <>
      <AnnouncementStrip items={stripItems} scroll={config.strip_scroll !== 'false'} />
      <Hero />

      {error && (
        <Section className="py-10 text-center">
          <p role="alert" className="text-ink">{error}</p>
          <button onClick={() => void refetch()} className="mt-4 min-h-11 rounded border border-onyx-300 px-6 text-sm text-onyx-300 hover:bg-onyx-300 hover:text-gold-100">Try again</button>
        </Section>
      )}

      {(loading || trending.length > 0) && (
        <section className="py-6">
          <OrnDivider className="mx-auto max-w-sm px-8" />
          <SectionHead title="Trending now" />
          <Section>
            {loading ? (
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">{Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}</div>
            ) : (
              <TrendingSlider products={trending} />
            )}
          </Section>
        </section>
      )}

      <section className="py-4">
        <Section>
          <div className="flex items-center justify-between gap-3 border-y border-gold-500/25 py-3">
            <h2 className="font-display text-lg tracking-[0.06em] text-onyx-300">All pieces</h2>
            <button onClick={() => setFiltersOpen(true)} aria-haspopup="dialog" className="inline-flex min-h-10 items-center gap-2 rounded border border-onyx-300 px-4 text-sm text-onyx-300">
              <SlidersHorizontal className="h-4 w-4" aria-hidden /> Filter{activeFilters > 0 && <span className="grid h-5 w-5 place-items-center rounded-full bg-onyx-300 text-[11px] text-white">{activeFilters}</span>}
            </button>
          </div>
          <p className="py-2 text-sm text-ink/70" aria-live="polite">{loading ? 'Loading…' : `${list.length} piece${list.length === 1 ? '' : 's'}`}</p>
          <FilterSheet open={filtersOpen} onClose={() => setFiltersOpen(false)} products={products} categories={categories} occasions={occasions} applied={filters} onApply={(f) => { setFilters(f); setShown(12); }} />
          {loading ? (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">{Array.from({ length: 8 }).map((_, i) => <SkeletonCard key={i} />)}</div>
          ) : list.length === 0 && !error ? (
            <div className="py-10 text-center">
              <p className="text-ink/70">No pieces match these choices.</p>
              <button onClick={() => setFilters(NONE)} className="mt-4 min-h-11 rounded bg-onyx-300 px-8 font-display text-xs tracking-[0.12em] text-gold-200">CLEAR FILTERS</button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">
              {list.slice(0, shown).map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
            </div>
          )}
          {list.length > shown && (
            <div className="mt-8 text-center">
              <p className="mb-3 text-sm text-ink/65">Showing {shown} of {list.length} pieces</p>
              <button onClick={() => setShown((n) => n + 12)} className="min-h-12 rounded border-2 border-onyx-300 px-10 font-display text-xs tracking-[0.14em] text-onyx-300 hover:bg-onyx-300 hover:text-gold-100">SHOW MORE</button>
            </div>
          )}
        </Section>
      </section>

      <Section className="py-8">
        <div className="jaali-maroon grid grid-cols-2 gap-x-3 gap-y-6 px-4 py-7 text-center text-[12px] text-cream-100 sm:grid-cols-4 sm:text-sm">
          {[
            { i: Lock, t: 'Secure payments', d: 'UPI, cards and netbanking via Razorpay' },
            { i: RotateCcw, t: '7-day returns', d: 'Raise it online from My orders' },
            { i: Truck, t: 'Delivered across India', d: 'With tracking you can follow' },
            { i: ShieldCheck, t: 'Honest descriptions', d: 'Material and finish stated on every piece' },
          ].map((x) => (
            <div key={x.t}><x.i className="mx-auto mb-2 h-6 w-6 text-gold-300" aria-hidden /><p className="font-display tracking-wide text-gold-100">{x.t}</p><p className="mx-auto mt-1 max-w-[180px] text-cream-200/85">{x.d}</p></div>
          ))}
        </div>
      </Section>

      <Section className="py-4">
        <div className="relative overflow-hidden bg-onyx-300 px-6 py-8 text-cream-100 sm:px-12 sm:py-10">
          <div className="relative z-10 max-w-md">
            <p className="font-deva text-gold-200">उपहार</p>
            <h2 className="font-display text-2xl tracking-wide text-gold-100 sm:text-3xl">Make it a gift</h2>
            <p className="mt-2 text-sm text-cream-100/90 sm:text-base">Choose gift wrap and add a personal message at checkout. We include it with the parcel.</p>
            <a href={shopHref()} className="mt-5 inline-flex min-h-11 items-center border border-gold-400 px-6 text-[11px] font-medium uppercase tracking-[0.2em] text-gold-100 hover:bg-white/10">Choose a gift</a>
          </div>
          <Gift className="absolute -right-4 -top-4 h-44 w-44 text-gold-400/15 sm:right-8 sm:h-60 sm:w-60" aria-hidden />
        </div>
      </Section>

      <About />

      <Section className="py-10">
        <section aria-labelledby="home-faq" className="mx-auto max-w-3xl">
          <h2 id="home-faq" className="font-display text-2xl tracking-[0.06em] text-onyx-300">Frequently asked questions</h2>
          <div className="mt-4 divide-y divide-gold-500/25 border-y border-gold-500/25">
            {faqs.map((f) => (
              <details key={f.q} className="group py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-[15px] tracking-wide text-onyx-300 [&::-webkit-details-marker]:hidden"><h3 className="inline">{f.q}</h3><span aria-hidden className="text-xl leading-none transition-transform group-open:rotate-45">+</span></summary>
                <p className="mt-2 text-[15px] leading-7 text-ink/85">{f.a}</p>
              </details>
            ))}
          </div>
        </section>
      </Section>

      <Section className="py-12">
        <SectionHead title="Visit our store" deva="हमारी दुकान" sub="See the pieces in person, try them on and get help choosing." />
        <div className="frame-gold mx-auto flex max-w-3xl flex-col gap-4 rounded-md bg-cream-50 p-6 sm:flex-row sm:items-start sm:justify-between">
          <p className="flex items-start gap-3 text-[15px] text-ink"><MapPin className="mt-0.5 h-5 w-5 flex-shrink-0 text-gold-500" aria-hidden />{config.address || SHOP_DEFAULTS.address}</p>
          <div className="flex flex-col gap-2 text-[15px]">
            <a href={`tel:+91${config.support_phone || SHOP_DEFAULTS.support_phone}`} className="inline-flex min-h-11 items-center gap-2 text-onyx-300 hover:underline"><Phone className="h-4 w-4" aria-hidden />{config.support_phone || SHOP_DEFAULTS.support_phone}</a>
            {config.map_url && <a href={config.map_url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-onyx-300 underline underline-offset-4">Open in Maps</a>}
          </div>
        </div>
      </Section>
    </>
  );
}

/** The running line under the header. Admin sets the messages and can switch the movement off (Admin > Store settings). */
function AnnouncementStrip({ items, scroll }: { items: string[]; scroll: boolean }) {
  const row = (hidden: boolean, k: string) => (
    <ul key={k} aria-hidden={hidden || undefined} className="flex shrink-0 items-center">
      {items.map((t, i) => (
        <li key={i} className="flex items-center whitespace-nowrap">
          <span className="px-6">{t}</span><span className="text-gold-500" aria-hidden>◆</span>
        </li>
      ))}
    </ul>
  );
  const cls = 'border-b border-cream-400 bg-cream-200 py-2 text-[10.5px] font-medium uppercase tracking-[0.16em] text-ink sm:text-xs';
  if (!scroll) {
    return <div className={`${cls} flex flex-wrap justify-center gap-x-2 px-2`} role="region" aria-label="Store announcements">{items.map((t, i) => <span key={i} className="px-3">{t}</span>)}</div>;
  }
  // enough copies that the track is always wider than the screen, then slide by exactly one copy
  const copies = Math.max(2, Math.ceil(8 / items.length) * 2);
  return (
    <div className={`${cls} marquee overflow-hidden`} role="region" aria-label="Store announcements">
      <div className="marquee-track flex w-max">
        {Array.from({ length: copies }, (_, n) => row(n > 0, String(n)))}
      </div>
    </div>
  );
}
