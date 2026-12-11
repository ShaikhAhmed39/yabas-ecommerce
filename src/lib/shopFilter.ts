import type { Product } from '@/types';

export type SortKey = 'new' | 'old' | 'low' | 'high' | 'off';

export const SORTS: { v: SortKey; l: string }[] = [
  { v: 'new', l: 'Newest first' },
  { v: 'old', l: 'Oldest first' },
  { v: 'low', l: 'Price: low to high' },
  { v: 'high', l: 'Price: high to low' },
  { v: 'off', l: 'Biggest discount' },
];

/** Quick price ranges. min / max are inclusive; null means no limit. */
export const BANDS: { l: string; min: number | null; max: number | null }[] = [
  { l: 'Any price', min: null, max: null },
  { l: 'Under ₹500', min: null, max: 499 },
  { l: '₹500 – ₹1,000', min: 500, max: 1000 },
  { l: '₹1,000 – ₹2,000', min: 1001, max: 2000 },
  { l: 'Above ₹2,000', min: 2001, max: null },
];

export interface Filters { category: string; q: string; min: number | null; max: number | null; inStock: boolean; sort: SortKey; trending: boolean; occasion: string }

/** A piece can suit several occasions ("Wedding, Festive"): split them so each one is its own choice. */
const occasionsOf = (p: Product) => (p.occasion_wear ?? '').split(/[,/|]/).map((x) => x.trim()).filter(Boolean);
export const occasionList = (products: Product[]) => [...new Set(products.flatMap(occasionsOf))].sort((a, b) => a.localeCompare(b));

const haystack = (p: Product) =>
  [p.title, p.category, p.sub_category, p.occasion_wear, p.material_type, p.polish_finish, p.description].join(' ').toLowerCase();

export function filterProducts(products: Product[], f: Filters): Product[] {
  const terms = f.q.toLowerCase().split(/\s+/).filter(Boolean);
  const out = products.filter((p) =>
    (f.category === 'All' || p.category === f.category) &&
    (!f.inStock || p.stock > 0) &&
    (!f.trending || p.is_featured) &&
    (!f.occasion || occasionsOf(p).some((o) => o.toLowerCase() === f.occasion.toLowerCase())) &&
    (f.min === null || p.selling_price >= f.min) &&
    (f.max === null || p.selling_price <= f.max) &&
    terms.every((t) => haystack(p).includes(t)));
  const disc = (p: Product) => (p.original_price > 0 ? (p.original_price - p.selling_price) / p.original_price : 0);
  const when = (p: Product) => +new Date(p.created_at);
  return [...out].sort((a, b) =>
    f.sort === 'low' ? a.selling_price - b.selling_price
      : f.sort === 'high' ? b.selling_price - a.selling_price
        : f.sort === 'off' ? disc(b) - disc(a)
          : f.sort === 'old' ? when(a) - when(b)
            : when(b) - when(a));
}

export function priceLabel(min: number | null, max: number | null): string {
  const hit = BANDS.find((b) => b.min === min && b.max === max);
  if (hit) return hit.l;
  const f = (n: number) => `₹${n.toLocaleString('en-IN')}`;
  return min !== null && max !== null ? `${f(min)} – ${f(max)}` : min !== null ? `From ${f(min)}` : max !== null ? `Up to ${f(max)}` : 'Any price';
}
