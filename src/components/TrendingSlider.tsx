import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ProductCard } from '@/components/ProductCard';
import type { Product } from '@/types';

/** Standard-size product cards that slide by themselves, one card at a time. Swipe, arrows and keyboard all work.
 *  It pauses while a finger or mouse is on it, and does not move by itself for visitors who asked for less motion. */
export function TrendingSlider({ products }: { products: Product[] }) {
  const track = useRef<HTMLDivElement>(null);
  const paused = useRef(false);
  const [calm] = useState(() => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  const step = useCallback((dir: 1 | -1) => {
    const el = track.current; if (!el) return;
    const card = el.firstElementChild as HTMLElement | null;
    const w = card ? card.getBoundingClientRect().width + 12 : el.clientWidth / 2;
    const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
    if (dir === 1 && atEnd) el.scrollTo({ left: 0, behavior: calm ? 'auto' : 'smooth' });
    else el.scrollBy({ left: dir * w, behavior: calm ? 'auto' : 'smooth' });
  }, [calm]);

  useEffect(() => {
    if (calm || products.length < 3) return;
    const id = window.setInterval(() => { if (!paused.current && !document.hidden) step(1); }, 3500);
    return () => window.clearInterval(id);
  }, [calm, products.length, step]);

  const hold = (v: boolean) => () => { paused.current = v; };

  return (
    <div className="relative" onMouseEnter={hold(true)} onMouseLeave={hold(false)} onTouchStart={hold(true)} onTouchEnd={() => { window.setTimeout(() => { paused.current = false; }, 4000); }} onFocus={hold(true)} onBlur={hold(false)}>
      <div ref={track} role="group" aria-roledescription="carousel" aria-label="Trending pieces"
        className="flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth pb-2 scrollbar-hide lg:gap-3">
        {products.map((p, i) => (
          <div key={p.id} className="w-[calc(50%-6px)] flex-shrink-0 snap-start md:w-[calc(33.333%-8px)] lg:w-[calc(25%-9px)]">
            <ProductCard product={p} index={i} />
          </div>
        ))}
      </div>
      {products.length > 2 && (
        <>
          <button type="button" onClick={() => step(-1)} aria-label="Previous pieces" className="absolute left-1 top-[38%] hidden h-11 w-11 place-items-center rounded-full border border-gold-500/50 bg-white/95 text-onyx-300 shadow md:grid"><ChevronLeft className="h-5 w-5" /></button>
          <button type="button" onClick={() => step(1)} aria-label="Next pieces" className="absolute right-1 top-[38%] hidden h-11 w-11 place-items-center rounded-full border border-gold-500/50 bg-white/95 text-onyx-300 shadow md:grid"><ChevronRight className="h-5 w-5" /></button>
        </>
      )}
    </div>
  );
}
