/** Small touches: icons wobble when something is saved, and a photo flies into the cart. */
type Kind = 'cart' | 'wish';

const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** The icon of this kind that is actually on screen right now (the header one or the bottom-bar one). */
function targetFor(kind: Kind): HTMLElement | null {
  const all = Array.from(document.querySelectorAll<HTMLElement>(`[data-fx="${kind}"]`));
  return all.find((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; }) ?? null;
}

export function bump(kind: Kind) {
  if (reduced()) return;
  document.querySelectorAll<HTMLElement>(`[data-fx="${kind}"]`).forEach((el) => {
    el.classList.remove('fx-wobble');
    void el.offsetWidth; // restart the animation if it is already running
    el.classList.add('fx-wobble');
    el.addEventListener('animationend', () => el.classList.remove('fx-wobble'), { once: true });
  });
}

/** Sends a round copy of the photo from the button to the cart icon, then makes the cart wobble. */
export function flyToCart(from: Element | null, imageUrl?: string): Promise<void> {
  return new Promise((resolve) => {
    const to = targetFor('cart');
    if (!from || !to || reduced()) { bump('cart'); resolve(); return; }
    const a = from.getBoundingClientRect();
    const b = to.getBoundingClientRect();
    const size = 64;
    const dot = document.createElement('div');
    dot.setAttribute('aria-hidden', 'true');
    Object.assign(dot.style, {
      position: 'fixed', left: '0', top: '0', width: `${size}px`, height: `${size}px`, borderRadius: '50%', zIndex: '9999', pointerEvents: 'none',
      background: imageUrl ? `#e9dfc9 center/cover url("${imageUrl}")` : '#a98445',
      border: '2px solid #fff', boxShadow: '0 10px 22px rgba(0,0,0,.35)',
    } as Partial<CSSStyleDeclaration>);
    document.body.appendChild(dot);
    const sx = a.left + a.width / 2 - size / 2, sy = a.top + a.height / 2 - size / 2;
    const ex = b.left + b.width / 2 - size / 2, ey = b.top + b.height / 2 - size / 2;
    const midX = sx + (ex - sx) * 0.5, midY = Math.min(sy, ey) - 90; // lift first, then drop into the cart
    const anim = dot.animate([
      { transform: `translate(${sx}px,${sy}px) scale(1)`, opacity: 1 },
      { transform: `translate(${midX}px,${midY}px) scale(.8)`, opacity: 1, offset: 0.45 },
      { transform: `translate(${ex}px,${ey}px) scale(.18)`, opacity: 0.25 },
    ], { duration: 750, easing: 'cubic-bezier(.45,.05,.55,.95)' });
    const done = () => { dot.remove(); bump('cart'); resolve(); };
    anim.onfinish = done; anim.oncancel = done;
  });
}
