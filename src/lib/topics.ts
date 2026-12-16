import type { Product } from '@/types';
import type { StoreConfig } from '@/lib/storeConfig';
import { collectionHref, slugify } from '@/lib/router';
import { SHOP_DEFAULTS } from '@/lib/policies';

/** Extra landing pages built ONLY from what the shop really sells:
 *   - price pages     /jewellery/under-2499   (only when at least 2 pieces fit and it is not simply "everything")
 *   - occasion pages  /jewellery/wedding      (only when at least 2 pieces are made for it)
 *   - the shop page   /shop-in-mira-road      (address, phone and what you can buy there)
 *  Nothing is invented: when the catalogue changes, the pages appear and disappear by themselves.
 *  Shared by the website and by the build step that writes the search-engine copy of each page. */
export interface Topic {
  slug: string; path: string; kind: 'price' | 'occasion' | 'place';
  title: string;        // the big heading
  seoTitle: string;     // the search-result title
  description: string;  // the search-result description (max 160)
  intro: string[];      // plain paragraphs
  products: Product[];
  links: { label: string; href: string }[];
}

const PRICE_LIMITS = [999, 1499, 1999, 2499, 2999, 3999, 4999, 6999, 9999, 14999, 19999];
const inr = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;
const sentence = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
const FINISH = "Every piece is imitation jewellery with a 1-gram gold-plated finish, not solid gold.";

export const topicPath = (kind: Topic['kind'], slug: string) => (kind === 'place' ? '/shop-in-mira-road' : `/jewellery/${slug}`);

function categoryLinks(list: Product[]) {
  const cats = [...new Set(list.map((p) => p.category).filter(Boolean))];
  return cats.map((c) => ({ label: `${c} (${list.filter((p) => p.category === c).length})`, name: c, href: collectionHref(c) }));
}

export function buildTopics(products: Product[], cfg: StoreConfig): Topic[] {
  const live = products.filter((p) => p.stock > 0);
  const topics: Topic[] = [];
  const allCats = [...new Set(products.map((p) => p.category).filter(Boolean))].map((c) => ({ label: c, href: collectionHref(c) }));

  // price pages
  let last = 0;
  for (const limit of PRICE_LIMITS) {
    const list = live.filter((p) => p.selling_price <= limit).sort((a, b) => a.selling_price - b.selling_price);
    if (list.length < 2 || list.length >= live.length || list.length === last) continue;
    last = list.length;
    const lo = list[0].selling_price, hi = list[list.length - 1].selling_price;
    const cats = categoryLinks(list);
    topics.push({
      slug: `under-${limit}`, path: topicPath('price', `under-${limit}`), kind: 'price',
      title: `Gold-plated jewellery under ${inr(limit)}`,
      seoTitle: `Gold-Plated Jewellery Under ${inr(limit)} Online in India`,
      description: `${list.length} pieces of gold-plated jewellery under ${inr(limit)} from Yaba's, Mira Road, Mumbai. From ${inr(lo)} to ${inr(hi)}, delivered across India.`.slice(0, 160),
      intro: [
        `${list.length} pieces from Yaba's Imitation & Jewellery cost ${inr(limit)} or less, from ${inr(lo)} to ${inr(hi)}. ${FINISH}`,
        `You will find ${cats.map((c) => `${c.name.toLowerCase()} (${list.filter((p) => p.category === c.name).length})`).join(', ')} here. Delivered across India, with returns accepted within 7 days of delivery.`,
      ],
      products: list, links: [],
    });
  }

  // occasion pages
  const occasions = [...new Set(live.map((p) => (p.occasion_wear ?? '').trim()).filter(Boolean))];
  for (const occ of occasions) {
    const list = live.filter((p) => (p.occasion_wear ?? '').trim().toLowerCase() === occ.toLowerCase());
    if (list.length < 2) continue;
    const slug = slugify(occ);
    const name = sentence(occ.toLowerCase());
    const cats = categoryLinks(list);
    topics.push({
      slug, path: topicPath('occasion', slug), kind: 'occasion',
      title: `${name} jewellery`,
      seoTitle: `${name} Gold-Plated Jewellery Online in India`,
      description: `${list.length} pieces of gold-plated jewellery for ${occ.toLowerCase()} from Yaba's, Mira Road, Mumbai: ${cats.map((c) => c.name.toLowerCase()).join(', ')}. Delivered across India.`.slice(0, 160),
      intro: [
        `${list.length} pieces from Yaba's Imitation & Jewellery are made for ${occ.toLowerCase()}: ${cats.map((c) => `${c.name.toLowerCase()} (${list.filter((p) => p.category === c.name).length})`).join(', ')}. ${FINISH}`,
        `Prices run from ${inr(Math.min(...list.map((p) => p.selling_price)))} to ${inr(Math.max(...list.map((p) => p.selling_price)))}. Delivered across India, with returns accepted within 7 days of delivery.`,
      ],
      products: list, links: [],
    });
  }

  // the shop
  const address = cfg.address || SHOP_DEFAULTS.address;
  const phone = cfg.support_phone || SHOP_DEFAULTS.support_phone;
  const cats = categoryLinks(products);
  topics.push({
    slug: 'mira-road', path: topicPath('place', 'mira-road'), kind: 'place',
    title: 'Imitation jewellery shop in Mira Road, Mumbai',
    seoTitle: 'Imitation Jewellery Shop in Mira Road, Mumbai',
    description: `Yaba's Imitation & Jewellery, ${address}. Gold-plated necklaces, bangles and bridal sets. Visit the shop or order online with delivery across India.`.slice(0, 160),
    intro: [
      `Yaba's Imitation & Jewellery is at ${address}. You can see the pieces in person, try them on and get help choosing.${cfg.support_hours ? ` Opening hours: ${cfg.support_hours}.` : ''} Call or WhatsApp ${phone} before you come if you want to check a piece is in.`,
      `We sell ${cats.length ? cats.map((c) => `${c.name.toLowerCase()} (${products.filter((p) => p.category === c.name).length})`).join(', ') : 'gold-plated jewellery'}. ${FINISH} If you cannot visit, the same pieces are available online and delivered across India.`,
    ],
    products: live.filter((p) => p.is_featured).concat(live.filter((p) => !p.is_featured)).slice(0, 4),
    links: allCats,
  });

  // every page links to the shop categories, to its neighbours and to the shop page
  const others = (t: Topic) => topics.filter((o) => o.slug !== t.slug).map((o) => ({ label: o.title, href: o.path }));
  for (const t of topics) t.links = [...allCats, ...others(t)];
  return topics;
}

/** Topic pages that suit a category page (same category inside), for the "More ways to shop" links. */
export function topicsForCategory(topics: Topic[], category: string): Topic[] {
  return topics.filter((t) => t.kind === 'place' || (category === 'All' ? true : t.products.some((p) => p.category === category)));
}
