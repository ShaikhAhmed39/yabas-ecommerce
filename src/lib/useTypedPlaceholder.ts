import { useEffect, type RefObject } from 'react';

/**
 * Types each of your real category names into a search box, then deletes it letter by letter, then the next one
 * ("Search Necklace" → "Search Kada" → ...). It changes the element directly, so the page does not re-render 10 times a second.
 * Visitors who asked their phone for less motion just see the first word.
 */
export function useTypedPlaceholder(ref: RefObject<HTMLElement | null>, words: string[], kind: 'placeholder' | 'text', prefix = 'Search ') {
  const key = words.join('|');
  useEffect(() => {
    const list = key ? key.split('|') : ['jewellery'];
    const put = (s: string) => {
      const el = ref.current; if (!el) return;
      if (kind === 'placeholder') (el as HTMLInputElement).placeholder = s; else el.textContent = s;
    };
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { put(`${prefix}${list[0]}…`); return; }
    let w = 0, n = 0, dir = 1, timer = 0;
    const tick = () => {
      const word = list[w % list.length];
      n += dir;
      put(prefix + word.slice(0, n) + (n === 0 ? '…' : ''));
      let delay = dir === 1 ? 110 : 55;
      if (dir === 1 && n >= word.length) { dir = -1; delay = 1400; }
      else if (dir === -1 && n <= 0) { dir = 1; w += 1; delay = 400; }
      timer = window.setTimeout(tick, delay);
    };
    timer = window.setTimeout(tick, 700);
    return () => window.clearTimeout(timer);
  }, [key, kind, prefix, ref]);
}
