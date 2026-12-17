import { productHref } from '@/lib/router';
import { imgVariant } from '@/utils/images';
import { usePhotoPeek } from '@/lib/usePhotoPeek';
import type { Product } from '@/types';

/** Gem-cut trending cards that glide across the screen without stopping.
 *  The row is shown twice side by side and slides by exactly one copy, so it loops with no jump.
 *  It pauses while a finger or mouse is on it. Visitors who asked for less motion get a normal swipeable row. */
export function TrendingSlider({ products }: { products: Product[] }) {
  const copy = (hidden: boolean) => (
    <ul aria-hidden={hidden || undefined} className="flex flex-shrink-0 gap-3 pr-3">
      {products.map((p, i) => (
        <TrendCard key={p.id} p={p} i={i} hidden={hidden} eager={i < 2} />
      ))}
    </ul>
  );
  // about 6 seconds per piece keeps the glide calm
  return (
    <div className="trend overflow-hidden pb-10 pt-4" role="region" aria-label="Trending pieces">
      <div className="trend-track flex w-max" style={{ ['--trend-dur' as string]: `${Math.max(products.length, 4) * 6}s` }}>
        {copy(false)}{copy(true)}
      </div>
    </div>
  );
}

function TrendCard({ p, i, hidden, eager }: { p: Product; i: number; hidden: boolean; eager: boolean }) {
  const { bind, peek } = usePhotoPeek(imgVariant(p.image_url, 'md'), p.title);
  return (
    <li className="w-[44vw] flex-shrink-0 sm:w-56 lg:w-64">
      {peek}
      {/* the shadow sits on this wrapper: a clipped shape would cut off its own shadow */}
      <div className="float-card" style={{ animationDelay: `${(i % 4) * -1.1}s` }}>
      <a href={productHref(p)} tabIndex={hidden ? -1 : undefined} className="facet group relative block aspect-[3/4.2] bg-gold-500/70 p-[1.5px]" {...bind}>
        <span className="facet jewel-panel relative block h-full w-full overflow-hidden">
        <img src={imgVariant(p.image_url, 'md')} alt={hidden ? '' : p.title} width={600} height={750} loading={eager ? 'eager' : 'lazy'} decoding="async" draggable={false} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
        <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-3 pb-4 pt-14 text-center">
          <span className="block line-clamp-1 font-display text-sm text-gold-100 sm:text-base">{p.title}</span>
          <span className="mt-2 inline-block border-b border-white pb-0.5 text-[11px] font-medium uppercase tracking-[0.2em] text-white">Shop now</span>
        </span>
        </span>
      </a>
      </div>
    </li>
  );
}
