import { useMemo } from 'react';
import { MapPin, MessageCircle, Phone } from 'lucide-react';
import { ProductCard } from '@/components/ProductCard';
import { SkeletonCard } from '@/components/SkeletonCard';
import { Section } from '@/components/ornaments';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { useProducts } from '@/context/ProductsContext';
import { useStoreConfig } from '@/lib/storeConfig';
import { useSeo } from '@/lib/seo';
import { buildTopics } from '@/lib/topics';
import { breadcrumbSchema, collectionSchema, organizationSchema } from '@/lib/schema';
import { SHOP_DEFAULTS } from '@/lib/policies';

export function TopicPage({ slug }: { slug: string }) {
  const { products, loading } = useProducts();
  const { config, whatsappLink } = useStoreConfig();
  const topic = useMemo(() => buildTopics(products, config).find((t) => t.slug === slug), [products, config, slug]);

  useSeo(loading ? null : topic ? {
    title: topic.seoTitle, description: topic.description, path: topic.path,
    jsonLd: topic.kind === 'place'
      ? [organizationSchema(config)[0], breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Shop in Mira Road', path: topic.path }])]
      : [collectionSchema(topic.title, topic.path, topic.intro[0], topic.products), breadcrumbSchema([{ name: 'Home', path: '/' }, { name: topic.title, path: topic.path }])],
  } : { title: 'Page not found', noindex: true });

  if (loading) return <Section className="py-10"><div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">{Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}</div></Section>;
  if (!topic) return <NotFoundPage />;

  const phone = config.support_phone || SHOP_DEFAULTS.support_phone;
  const wa = whatsappLink() ?? `https://wa.me/91${SHOP_DEFAULTS.whatsapp_number}`;
  return (
    <div className="pb-12">
      <Section className="pt-8">
        <nav aria-label="Breadcrumb" className="text-sm text-ink/60"><a href="/" className="hover:underline">Home</a> › <span>{topic.title}</span></nav>
        <h1 className="mt-4 font-display text-3xl text-onyx-300 sm:text-4xl">{topic.title}</h1>
        <div className="mt-4 max-w-3xl space-y-3 text-[15px] leading-7 text-ink/85">{topic.intro.map((t, i) => <p key={i}>{t}</p>)}</div>

        {topic.kind === 'place' && (
          <div className="frame-gold mt-6 flex max-w-3xl flex-col gap-3 rounded-md bg-cream-50 p-5 text-[15px] text-ink">
            <p className="flex items-start gap-3"><MapPin className="mt-0.5 h-5 w-5 flex-shrink-0 text-gold-500" aria-hidden />{config.address || SHOP_DEFAULTS.address}</p>
            <div className="flex flex-wrap gap-2">
              <a href={`tel:+91${phone}`} className="inline-flex min-h-11 items-center gap-2 rounded border border-onyx-300 px-4 text-onyx-300"><Phone className="h-4 w-4" aria-hidden />{phone}</a>
              <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded border border-onyx-300 px-4 text-onyx-300"><MessageCircle className="h-4 w-4" aria-hidden />WhatsApp</a>
              {config.map_url && <a href={config.map_url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center rounded bg-onyx-300 px-4 text-gold-100">Open in Maps</a>}
            </div>
          </div>
        )}
      </Section>

      <Section className="mt-8">
        {topic.kind === 'place' && <h2 className="mb-4 font-display text-xl tracking-[0.06em] text-onyx-300">Available now</h2>}
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">
          {topic.products.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
        </div>
      </Section>

      <Section className="mt-12">
        <h2 className="font-display text-xl tracking-[0.06em] text-onyx-300">More ways to shop</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {topic.links.map((l) => (
            <li key={l.href}><a href={l.href} className="inline-flex min-h-11 items-center rounded-full border border-gold-500/60 px-4 text-sm text-onyx-300 hover:bg-cream-200">{l.label}</a></li>
          ))}
        </ul>
      </Section>
    </div>
  );
}
