import { useEffect, useRef, useState } from 'react';
import { go, shopHref } from '@/lib/router';

/** A closed envelope with a wax-style seal. Tapping the seal opens the flap, lifts the letter, then takes the visitor to the shop. */
export function GiftEnvelope() {
  const [open, setOpen] = useState(false);
  const timer = useRef<number>();
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const explore = () => {
    if (open) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { go(shopHref()); return; }
    setOpen(true);
    window.setTimeout(() => box.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 560); // keep the opening letter in view
    timer.current = window.setTimeout(() => go(shopHref()), 1700);
  };

  const paper = '#F6EBD8';
  return (
    <div ref={box} className="mx-auto w-full max-w-[560px] transition-[padding] duration-500 ease-out" style={{ paddingTop: open ? 'clamp(90px,22vw,170px)' : 24, perspective: 1100 }}>
      <div className="relative aspect-[2.05/1] w-full" style={{ filter: 'drop-shadow(0 18px 18px rgba(58,36,10,.28))' }}>
        {/* back of the envelope */}
        <div className="absolute inset-0 rounded-[6px] border border-gold-500/60" style={{ background: '#E4D3B4' }} />

        {/* the letter */}
        <div
          className="absolute inset-x-[6%] z-[2] rounded-[4px] border border-gold-500/30 px-4 py-3 text-ink shadow-[0_2px_8px_rgba(0,0,0,.15)] transition-transform duration-[900ms] ease-[cubic-bezier(.3,.7,.2,1)] sm:px-7 sm:py-5"
          style={{ top: '10%', height: '78%', background: '#FFFDF8', transform: open ? 'translateY(-88%)' : 'translateY(0)', transitionDelay: open ? '450ms' : '0ms' }}
          aria-hidden={!open}
        >
          <p className="font-display text-[15px] italic text-[#7A1230] sm:text-xl">Dear you,</p>
          <p className="mt-1 text-[12px] leading-[1.5] text-ink/80 sm:text-[15px] sm:leading-7">
            Buying for someone else? Pick the piece, tick gift wrap at checkout and tell us what to write. We&apos;ll pack it with care and send it to them.
          </p>
          <p className="mt-1 text-center font-display text-[13px] italic text-[#7A1230] sm:text-base">with love, Yaba&apos;s</p>
        </div>

        {/* front folds: left, right and bottom */}
        <div className="absolute inset-0 z-[3]" style={{ background: '#EBDCC0', clipPath: 'polygon(0 0, 52% 56%, 0 100%)' }} />
        <div className="absolute inset-0 z-[3]" style={{ background: '#E7D7B8', clipPath: 'polygon(100% 0, 48% 56%, 100% 100%)' }} />
        <div className="absolute inset-0 z-[3]" style={{ background: paper, clipPath: 'polygon(0 100%, 50% 50%, 100% 100%)' }} />
        <p className="absolute inset-x-0 bottom-[9%] z-[4] text-center font-display text-[13px] italic text-[#7A1230]/80 sm:text-base">for someone special</p>

        {/* the flap, hinged on the top edge */}
        <div
          className="absolute inset-0 transition-transform duration-[700ms] ease-in-out"
          style={{ transformOrigin: '50% 0', transform: open ? 'rotateX(180deg)' : 'rotateX(0)', zIndex: open ? 1 : 5, transitionProperty: 'transform', transitionDelay: '0ms', backfaceVisibility: 'visible' }}
        >
          <div className="absolute inset-0" style={{ background: open ? '#D9C6A3' : '#F0E3CB', clipPath: 'polygon(0 0, 100% 0, 50% 60%)', transition: 'background .3s .25s' }} />
        </div>

        {/* the seal that closes it: this is the button */}
        <button
          type="button" onClick={explore} aria-label="Explore our pieces" disabled={open}
          className="absolute left-1/2 top-[60%] z-[6] grid h-[78px] w-[78px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full text-center font-display text-[12px] leading-tight tracking-[0.08em] text-white outline-none transition-all duration-500 focus-visible:ring-2 focus-visible:ring-[#7A1230] focus-visible:ring-offset-2 sm:h-[96px] sm:w-[96px] sm:text-[14px]"
          style={{
            background: 'radial-gradient(circle at 32% 28%, #F0587E, #C8204F 55%, #8C1038)',
            boxShadow: '0 6px 12px rgba(120,10,40,.45), inset 0 -4px 6px rgba(60,0,20,.35), inset 0 3px 4px rgba(255,255,255,.35)',
            opacity: open ? 0 : 1, transform: `translate(-50%,-50%) scale(${open ? 0.5 : 1})`,
            animation: open ? 'none' : 'seal-beat 1.8s ease-in-out infinite',
          }}
        >
          <span>Explore<br />now</span>
        </button>
      </div>
    </div>
  );
}
