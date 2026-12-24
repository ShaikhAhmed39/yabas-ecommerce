import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { optimizeMedia, safeLink, type Banner } from '@/lib/banners';

/** Full-width clickable banners. Every slide is one link; the picture already carries the words and the button.
 *  Slides share one grid cell so the box is as tall as the tallest picture and nothing jumps. */
export function BannerSlider({ banners }: { banners: Banner[] }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchX = useRef<number | null>(null);
  const [raw, setRaw] = useState<Record<string, true>>({}); // media whose optimised link failed: use the original
  const pick = (u: string, kind: 'image' | 'video', w?: number) => (raw[u] ? u : optimizeMedia(u, kind, w));
  const failed = (u: string) => setRaw((r) => (r[u] ? r : { ...r, [u]: true }));
  const n = banners.length;
  const cur = active < n ? active : 0;
  const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  // video only when the visitor has not asked for less motion or data saving
  const saveData = typeof navigator !== 'undefined' && Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);
  const playVideo = !reduced && !saveData;

  useEffect(() => {
    if (n < 2 || paused || reduced) return;
    const t = window.setInterval(() => setActive((c) => (c + 1) % n), 6000);
    return () => window.clearInterval(t);
  }, [n, paused, reduced]);

  const prev = () => setActive((c) => (c - 1 + n) % n);
  const next = () => setActive((c) => (c + 1) % n);

  return (
    <section id="home" aria-roledescription="carousel" aria-label="Featured collections" className="relative isolate overflow-hidden bg-[#F1E9DA] dark:bg-[#161B30]"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}
      onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        if (touchX.current === null || n < 2) return;
        const dx = e.changedTouches[0].clientX - touchX.current; touchX.current = null;
        if (Math.abs(dx) > 40) (dx < 0 ? next : prev)();
      }}>
      <div className="mx-auto grid max-w-[1920px]">
        {banners.map((b, i) => {
          const on = i === cur;
          return (
            <a key={b.id} href={safeLink(b.link_url)} aria-roledescription="slide" aria-label={`${i + 1} of ${n}: ${b.alt || 'Shop now'}`}
              aria-hidden={!on} tabIndex={on ? 0 : -1}
              className={`col-start-1 row-start-1 block transition-opacity duration-700 ${on ? 'opacity-100' : 'pointer-events-none opacity-0'}`}>
              {b.video_url && on && playVideo ? (
                <video src={pick(b.video_url, 'video')} onError={() => failed(b.video_url as string)} poster={pick(b.desktop_url, 'image')} autoPlay muted loop playsInline preload="metadata" aria-label={b.alt || 'Shop now'}
                  className="block h-auto w-full object-cover md:max-h-[calc(100svh-150px)] md:min-h-[360px]" />
              ) : (
              <picture>
                {b.mobile_url && <source media="(max-width: 767px)" srcSet={pick(b.mobile_url, 'image', 1080)} />}
                <img src={pick(b.desktop_url, 'image')} onError={() => { failed(b.desktop_url); if (b.mobile_url) failed(b.mobile_url); }} alt={b.alt || 'Shop now'} decoding="async"
                  {...{ fetchpriority: i === 0 ? 'high' : 'auto' }} loading={i === 0 ? 'eager' : 'lazy'}
                  className="block h-auto w-full object-cover md:max-h-[calc(100svh-150px)] md:min-h-[360px]" />
              </picture>
              )}
            </a>
          );
        })}
      </div>
      {n > 1 && (
        <>
          <button type="button" onClick={prev} aria-label="Previous banner" className="absolute left-2 top-1/2 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-ink shadow md:grid"><ChevronLeft className="h-5 w-5" /></button>
          <button type="button" onClick={next} aria-label="Next banner" className="absolute right-2 top-1/2 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-ink shadow md:grid"><ChevronRight className="h-5 w-5" /></button>
          <div className="absolute inset-x-0 bottom-1 flex justify-center" role="group" aria-label="Choose banner">
            {banners.map((_, i) => (
              <button key={i} type="button" onClick={() => setActive(i)} aria-label={`Show banner ${i + 1}`} aria-current={cur === i ? 'true' : undefined} className="grid h-6 w-6 place-items-center">
                <span className={`block h-1.5 rounded-full transition-all ${cur === i ? 'w-6 bg-ink' : 'w-1.5 bg-ink/40'}`} />
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
