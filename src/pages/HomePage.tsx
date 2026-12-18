import { useMemo, useState } from 'react';
import { SlidersHorizontal, ArrowRight } from 'lucide-react';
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

/** Two satin ribbons crossing at a bow. Shaded so they look raised off the card. */
function GiftRibbon() {
  const band = 'absolute shadow-[0_8px_12px_-4px_rgba(58,6,20,.5)]';
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden>
      {/* horizontal ribbon */}
      <div className={`${band} inset-x-0 bottom-[34px] h-[26px] sm:bottom-[44px] sm:h-[34px]`} style={{ background: 'linear-gradient(180deg,#6E0E2A 0%,#C63358 38%,#A5193F 68%,#5E0C24 100%)' }} />
      {/* vertical ribbon, passes over the horizontal one */}
      <div className={`${band} inset-y-0 left-[44px] w-[30px] sm:left-[64px] sm:w-[40px]`} style={{ background: 'linear-gradient(90deg,#5E0C24 0%,#A5193F 30%,#C63358 55%,#6E0E2A 100%)' }} />
      {/* bow sitting where they cross */}
      <svg viewBox="0 0 120 100" className="absolute bottom-[47px] left-[59px] h-[84px] w-[100px] -translate-x-1/2 translate-y-[38%] drop-shadow-[0_6px_6px_rgba(58,6,20,.5)] sm:bottom-[61px] sm:left-[84px] sm:h-[104px] sm:w-[125px]">
        <defs>
          <linearGradient id="bw-loop" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#E0557A" /><stop offset=".5" stopColor="#B21F48" /><stop offset="1" stopColor="#6E0E2A" /></linearGradient>
          <linearGradient id="bw-loop2" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#E0557A" /><stop offset=".5" stopColor="#B21F48" /><stop offset="1" stopColor="#6E0E2A" /></linearGradient>
          <radialGradient id="bw-knot" cx=".35" cy=".3" r=".8"><stop offset="0" stopColor="#F07A9A" /><stop offset=".6" stopColor="#A5193F" /><stop offset="1" stopColor="#5E0C24" /></radialGradient>
        </defs>
        <path d="M56 54 L30 96 L47 91 L57 68Z" fill="#8E1736" />
        <path d="M64 54 L90 96 L73 91 L63 68Z" fill="#7A1230" />
        <path d="M60 50 C30 8 0 20 8 48 C14 70 40 62 60 50Z" fill="url(#bw-loop)" />
        <path d="M60 50 C90 8 120 20 112 48 C106 70 80 62 60 50Z" fill="url(#bw-loop2)" />
        <path d="M58 50 C38 24 18 28 17 44" fill="none" stroke="#F4A0B8" strokeOpacity=".55" strokeWidth="2" strokeLinecap="round" />
        <path d="M62 50 C82 24 102 28 103 44" fill="none" stroke="#F4A0B8" strokeOpacity=".4" strokeWidth="2" strokeLinecap="round" />
        <ellipse cx="60" cy="52" rx="11" ry="12" fill="url(#bw-knot)" />
      </svg>
    </div>
  );
}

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

  const mapQuery = encodeURIComponent(config.address || SHOP_DEFAULTS.address);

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

      <Section className="py-10">
        <div className="facet bg-gold-500/60 p-[1.5px]" style={{ ['--cut' as string]: '28px' }}>
          <div className="facet relative overflow-hidden bg-[#F3E8E6] pb-24 pt-9 pl-[104px] pr-6 sm:pb-28 sm:pt-12 sm:pl-[150px] sm:pr-12" style={{ ['--cut' as string]: '28px' }}>
            <GiftRibbon />
            <div className="relative max-w-xl">
              <p className="font-deva text-[#8E1F3F]">उपहार</p>
              <h2 className="font-display text-3xl tracking-wide text-[#7A1230] sm:text-4xl">Buying for someone else?</h2>
              <p className="mt-2 text-[15px] leading-7 text-ink/75">Pick the piece, tick gift wrap at checkout and write a few words for them. We pack it nicely and include your message with the parcel.</p>
              <ol className="mt-5 grid gap-3 sm:grid-cols-3 sm:gap-5">
                {['Choose a piece', 'Tick gift wrap and add your message', 'Enter their address and we send it'].map((t, i) => (
                  <li key={t} className="flex items-start gap-3 border-t border-[#8E1F3F]/30 pt-3">
                    <span className="font-display text-2xl leading-none text-[#8E1F3F]">{i + 1}</span>
                    <span className="text-[14.5px] leading-6 text-ink">{t}</span>
                  </li>
                ))}
              </ol>
              <a href={shopHref()} aria-label="Explore pieces to gift" className="heart-beat relative mt-4 grid h-[150px] w-[168px] place-items-center text-white outline-none focus-visible:ring-2 focus-visible:ring-[#7A1230] focus-visible:ring-offset-2">
                <svg viewBox="0 0 100 92" className="absolute inset-0 h-full w-full" aria-hidden>
                  <defs>
                    <linearGradient id="hb-fill" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stopColor="#F0587E" /><stop offset=".55" stopColor="#C8204F" /><stop offset="1" stopColor="#8C1038" /></linearGradient>
                    <radialGradient id="hb-shine" cx=".3" cy=".2" r=".5"><stop offset="0" stopColor="#fff" stopOpacity=".55" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
                  </defs>
                  <path d="M50 88 C10 58 -2 34 14 16 C28 2 46 8 50 24 C54 8 72 2 86 16 C102 34 90 58 50 88Z" fill="url(#hb-fill)" />
                  <path d="M50 88 C10 58 -2 34 14 16 C28 2 46 8 50 24 C54 8 72 2 86 16 C102 34 90 58 50 88Z" fill="url(#hb-shine)" />
                </svg>
                <span className="relative -mt-3 inline-flex items-center gap-1 text-[11px] font-medium uppercase tracking-[0.14em]">Explore now <ArrowRight className="h-3.5 w-3.5" aria-hidden /></span>
              </a>
            </div>
          </div>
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
        <div className="mx-auto max-w-4xl border border-gold-500/50 p-1.5">
          <iframe
            title="Yaba's store on Google Maps" loading="lazy" referrerPolicy="no-referrer-when-downgrade"
            src={`https://www.google.com/maps?q=${mapQuery}&output=embed`}
            className="block h-[320px] w-full border-0 sm:h-[400px]"
          />
        </div>
        <p className="mt-3 text-center text-sm">
          <a href={config.map_url || `https://www.google.com/maps/search/?api=1&query=${mapQuery}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-onyx-300 underline underline-offset-4">Get directions</a>
        </p>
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
