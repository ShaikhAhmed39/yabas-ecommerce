import { useEffect, useRef } from 'react';
import { productHref } from '@/lib/router';
import { imgVariant } from '@/utils/images';
import { usePhotoPeek } from '@/lib/usePhotoPeek';
import type { Product } from '@/types';

/** Gem-cut trending cards that glide across the screen on their own and can also be moved by hand.
 *  The row is shown three times in a row inside a scrolling strip. The strip creeps forward by itself; touching,
 *  dragging or hovering pauses it, a finger swipe or mouse drag moves it, and it carries on a moment after you let go.
 *  Whenever the strip reaches the edge of the middle copy it jumps by exactly one copy, which looks identical, so it never ends.
 *  Visitors who asked for less motion get no automatic gliding, only the swipe. */
export function TrendingSlider({ products }: { products: Product[] }) {
  const box = useRef<HTMLDivElement>(null);
  const first = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const el = box.current;
    const one = first.current;
    if (!el || !one || products.length === 0) return;
    let copyW = one.offsetWidth;
    let pos = copyW; // start in the middle copy so both directions have room
    el.scrollLeft = pos;
    const speed = () => copyW / (Math.max(products.length, 4) * 6); // pixels per second: about 6 s per piece
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let paused = false;
    let visible = true;
    let resume: number | undefined;
    let last = 0;
    let raf = 0;
    let drag: { x: number; left: number; moved: boolean } | null = null;
    let justDragged = false;

    const wrap = () => {
      if (!copyW) return;
      if (el.scrollLeft >= copyW * 1.5) el.scrollLeft -= copyW;
      else if (el.scrollLeft < copyW * 0.5) el.scrollLeft += copyW;
    };
    const hold = () => { paused = true; window.clearTimeout(resume); };
    const letGo = (after = 2200) => {
      window.clearTimeout(resume);
      resume = window.setTimeout(() => { pos = el.scrollLeft; paused = false; }, after);
    };
    const tick = (t: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.1, (t - last) / 1000);
      last = t;
      if (paused || !visible || reduce || document.hidden) return;
      pos += speed() * dt;
      if (pos >= copyW * 1.5) pos -= copyW;
      el.scrollLeft = pos;
    };

    const onTouchStart = () => hold();
    const onTouchEnd = () => letGo();
    const onEnter = (e: PointerEvent) => { if (e.pointerType === 'mouse') hold(); };
    const onLeave = (e: PointerEvent) => { if (e.pointerType === 'mouse') { drag = null; letGo(600); } };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      drag = { x: e.clientX, left: el.scrollLeft, moved: false };
    };
    const onMove = (e: PointerEvent) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (Math.abs(dx) > 5) drag.moved = true;
      if (drag.moved) el.scrollLeft = drag.left - dx;
    };
    const onUp = () => {
      if (drag?.moved) { justDragged = true; window.setTimeout(() => { justDragged = false; }, 0); }
      drag = null;
    };
    // a mouse drag must not open the product it ended on
    const onClick = (e: MouseEvent) => { if (justDragged) { e.preventDefault(); e.stopPropagation(); } };
    // a move we did not make ourselves (wheel, trackpad, keyboard, swipe) pauses the glide until it stops
    const onScroll = () => {
      if (Math.abs(el.scrollLeft - pos) > 3) { hold(); letGo(); }
      wrap();
    };
    const measure = () => { copyW = one.offsetWidth; };

    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchend', onTouchEnd, { passive: true });
    el.addEventListener('touchcancel', onTouchEnd, { passive: true });
    el.addEventListener('pointerenter', onEnter);
    el.addEventListener('pointerleave', onLeave);
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    el.addEventListener('click', onClick, true);
    el.addEventListener('scroll', onScroll, { passive: true });
    el.addEventListener('focusin', hold);
    const onFocusOut = () => letGo(600);
    el.addEventListener('focusout', onFocusOut);
    const ro = new ResizeObserver(measure);
    ro.observe(one);
    const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) pos = el.scrollLeft; });
    io.observe(el);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(resume);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('pointerup', onUp);
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('touchcancel', onTouchEnd);
      el.removeEventListener('pointerenter', onEnter);
      el.removeEventListener('pointerleave', onLeave);
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('click', onClick, true);
      el.removeEventListener('scroll', onScroll);
      el.removeEventListener('focusin', hold);
      el.removeEventListener('focusout', onFocusOut);
    };
  }, [products.length]);

  const copy = (n: number) => (
    <ul key={n} ref={n === 0 ? first : undefined} aria-hidden={n > 0 || undefined} className="flex flex-shrink-0 gap-3 pr-3">
      {products.map((p, i) => (
        <TrendCard key={p.id} p={p} i={i} hidden={n > 0} eager={n === 0 && i < 2} />
      ))}
    </ul>
  );
  return (
    <div ref={box} className="trend trend-scroll pb-10 pt-4" role="region" aria-label="Trending pieces">
      <div className="flex w-max">{copy(0)}{copy(1)}{copy(2)}</div>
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
      <a href={productHref(p)} tabIndex={hidden ? -1 : undefined} className="facet group relative block aspect-[3/4.2] bg-gold-500/70 p-[1.5px]" draggable={false} {...bind}>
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
