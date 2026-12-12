import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type TouchEvent } from 'react';
import { createPortal } from 'react-dom';

/** Press and hold a product photo on a phone: it pops out big. Let go and it shrinks back.
 *  A normal tap still opens the product, and scrolling is never blocked (moving the finger cancels the peek). */
export function usePhotoPeek(src: string, alt: string) {
  const [phase, setPhase] = useState<'off' | 'on' | 'out'>('off');
  const leave = useRef<number>();
  const timer = useRef<number>();
  const start = useRef<{ x: number; y: number } | null>(null);
  const held = useRef(false);

  // letting go: the photo shrinks back to its real size, then goes
  const stop = () => {
    window.clearTimeout(timer.current); start.current = null;
    setPhase((p) => {
      if (p !== 'on') return p;
      window.clearTimeout(leave.current);
      leave.current = window.setTimeout(() => setPhase('off'), 200);
      return 'out';
    });
  };
  useEffect(() => () => { window.clearTimeout(timer.current); window.clearTimeout(leave.current); }, []);

  // while the finger stays down on the enlarged photo, the page must not scroll and the photo must not shrink
  useEffect(() => {
    if (phase !== 'on') return;
    const block = (e: Event) => { if (e.cancelable) e.preventDefault(); };
    document.addEventListener('touchmove', block, { passive: false });
    return () => document.removeEventListener('touchmove', block);
  }, [phase]);

  const bind = {
    style: { WebkitTouchCallout: 'none', WebkitUserSelect: 'none', userSelect: 'none' } as CSSProperties,
    onTouchStart: (e: TouchEvent) => {
      const t = e.touches[0];
      start.current = { x: t.clientX, y: t.clientY };
      held.current = false;
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => { held.current = true; window.clearTimeout(leave.current); setPhase('on'); try { navigator.vibrate?.(10); } catch { /* not supported */ } }, 350);
    },
    onTouchMove: (e: TouchEvent) => {
      if (!start.current || held.current) return; // once enlarged it stays until the finger lifts
      const t = e.touches[0];
      if (Math.hypot(t.clientX - start.current.x, t.clientY - start.current.y) > 12) stop(); // the visitor is scrolling
    },
    onTouchEnd: () => { stop(); window.setTimeout(() => { held.current = false; }, 500); },
    onTouchCancel: () => { stop(); held.current = false; },
    onContextMenu: (e: MouseEvent) => { if (start.current || held.current) e.preventDefault(); },
    onDragStart: (e: React.DragEvent) => { if (start.current || held.current) e.preventDefault(); },
    // letting go after a hold must not open the product page
    onClick: (e: MouseEvent) => { if (held.current) { e.preventDefault(); e.stopPropagation(); held.current = false; } },
  };

  const peek = phase !== 'off'
    ? createPortal(
      <div aria-hidden className={`peek-backdrop ${phase === 'out' ? 'peek-out' : ''} pointer-events-none fixed inset-0 z-[120] grid place-items-center bg-black/60 p-4`}>
        <img src={src} alt={alt} className={`peek-img ${phase === 'out' ? 'peek-img-out' : ''} max-h-[80vh] max-w-[92vw] rounded-lg border border-gold-500/60 object-contain shadow-2xl`} />
      </div>,
      document.body,
    )
    : null;

  return { bind, peek };
}
