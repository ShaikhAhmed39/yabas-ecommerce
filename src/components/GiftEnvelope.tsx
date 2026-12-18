import { useEffect, useRef, useState } from 'react';
import { go, shopHref } from '@/lib/router';

const LINER = 'repeating-linear-gradient(45deg, rgba(212,170,80,.28) 0 1px, transparent 1px 7px), repeating-linear-gradient(-45deg, rgba(212,170,80,.28) 0 1px, transparent 1px 7px), #7A1230';
const FLAP = 'M0 0 H410 L219 119 Q205 129 191 119 Z';

/** A paper envelope. Tap the wax seal to open it: the flap lifts, a letter slides out, and the shining button on the letter opens the shop. */
export function GiftEnvelope() {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const timer = useRef<number>();
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const openIt = () => {
    if (open) return;
    setOpen(true);
    timer.current = window.setTimeout(() => box.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 600); // keep the letter in view
  };

  return (
    <div ref={box} className="mx-auto w-full max-w-[560px] transition-[padding] duration-500 ease-out" style={{ paddingTop: open ? 'clamp(115px,30vw,175px)' : 24 }}>
      <div className="relative aspect-[2.05/1] w-full" style={{ filter: 'drop-shadow(0 16px 14px rgba(58,36,10,.30)) drop-shadow(0 2px 2px rgba(58,36,10,.25))' }}>
        {/* inside of the envelope (the patterned lining) */}
        <div className="absolute inset-[1.5px] rounded-[3px]" style={{ background: LINER }} />

        {/* the letter */}
        <div
          className="absolute inset-x-[6%] z-[2] flex flex-col rounded-[3px] px-4 pb-3 pt-3 text-ink shadow-[0_2px_10px_rgba(0,0,0,.22)] transition-transform duration-[1000ms] ease-[cubic-bezier(.3,.7,.2,1)] sm:px-7 sm:pb-5 sm:pt-5"
          style={{
            top: '4%', height: '96%', transform: open ? 'translateY(-72%)' : 'translateY(0)', transitionDelay: open ? '450ms' : '0ms',
            background: 'repeating-linear-gradient(180deg, transparent 0 25px, rgba(122,18,48,.06) 25px 26px), linear-gradient(180deg,#FFFEFA,#FBF5E8)',
          }}
          aria-hidden={!open}
        >
          <p className="font-display text-[16px] italic text-[#7A1230] sm:text-[22px]">Dear you,</p>
          <p className="mt-1 text-[12px] leading-[1.45] text-ink/80 sm:text-[15px] sm:leading-[1.65]">
            Buying for someone else? Pick a piece, tick gift wrap at checkout and write your message. We&apos;ll pack it with care. <span className="font-display italic text-[#7A1230]">With love, Yaba&apos;s</span>
          </p>
          <a
            href={shopHref()} tabIndex={open ? 0 : -1}
            onClick={(e) => { e.preventDefault(); go(shopHref()); }}
            className="shine-btn relative mx-auto mt-auto inline-flex min-h-10 items-center justify-center overflow-hidden rounded-full px-8 text-[12px] font-medium uppercase tracking-[0.2em] text-white outline-none focus-visible:ring-2 focus-visible:ring-[#7A1230] focus-visible:ring-offset-2 sm:min-h-12 sm:px-10 sm:text-[13px]"
            style={{ background: 'linear-gradient(180deg,#F0587E,#C8204F 55%,#9A1240)', boxShadow: '0 6px 12px rgba(150,20,60,.35), inset 0 1px 2px rgba(255,255,255,.45)' }}
          >Explore now</a>
        </div>

        {/* front of the envelope: three folded panels with creases, edge highlights and paper grain */}
        <svg viewBox="0 0 410 200" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 z-[3] h-full w-full" aria-hidden>
          <defs>
            <linearGradient id="ev-l" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#EADCBF" /><stop offset="1" stopColor="#D9C6A2" /></linearGradient>
            <linearGradient id="ev-r" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#E8D9BB" /><stop offset="1" stopColor="#D6C29C" /></linearGradient>
            <linearGradient id="ev-b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#F8F0DE" /><stop offset="1" stopColor="#EBDDC0" /></linearGradient>
            <filter id="ev-grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4" /><feColorMatrix values="0 0 0 0 .45  0 0 0 0 .34  0 0 0 0 .18  0 0 0 .55 -.12" /></filter>
          </defs>
          <path d="M0 0 L205 106 L0 200Z" fill="url(#ev-l)" />
          <path d="M410 0 L205 106 L410 200Z" fill="url(#ev-r)" />
          <path d="M0 200 L205 98 L410 200Z" fill="url(#ev-b)" />
          <g fill="none" strokeLinejoin="round">
            <path d="M0 0 L205 106 L0 200" stroke="rgba(100,72,36,.42)" strokeWidth=".9" />
            <path d="M410 0 L205 106 L410 200" stroke="rgba(100,72,36,.42)" strokeWidth=".9" />
            <path d="M0 200 L205 98 L410 200" stroke="rgba(100,72,36,.5)" strokeWidth=".9" />
            <path d="M2 4 L205 108" stroke="rgba(255,255,255,.5)" strokeWidth=".8" />
            <path d="M408 4 L205 108" stroke="rgba(255,255,255,.4)" strokeWidth=".8" />
            <path d="M4 198 L205 100.5 L406 198" stroke="rgba(255,255,255,.65)" strokeWidth=".8" />
          </g>
          <rect width="410" height="200" filter="url(#ev-grain)" style={{ mixBlendMode: 'multiply' }} opacity=".55" />
          <text x="205" y="176" textAnchor="middle" fontSize="11.5" fontStyle="italic" fill="#7A1230" fillOpacity=".8" style={{ fontFamily: 'Georgia, serif' }}>for someone special</text>
        </svg>

        {/* the flap: cream on the outside, patterned lining on the inside */}
        <div
          className="absolute inset-0 transition-transform duration-[800ms] ease-in-out"
          style={{ transformOrigin: '50% 0', transformStyle: 'preserve-3d', transform: `rotateX(${open ? 180 : 0}deg)`, zIndex: open ? 1 : 5 }}
        >
          <svg viewBox="0 0 410 200" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" style={{ backfaceVisibility: 'hidden', filter: 'drop-shadow(0 3px 2px rgba(60,40,10,.35))' }} aria-hidden>
            <defs>
              <linearGradient id="ev-f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#F6ECD6" /><stop offset="1" stopColor="#E7D6B6" /></linearGradient>
            </defs>
            <path d={FLAP} fill="url(#ev-f)" stroke="rgba(100,72,36,.45)" strokeWidth=".9" />
            <path d="M3 2 H407 L219 117" fill="none" stroke="rgba(255,255,255,.6)" strokeWidth=".8" />
            <rect width="410" height="200" filter="url(#ev-grain)" style={{ mixBlendMode: 'multiply', clipPath: 'polygon(0 0,100% 0,53% 60%,47% 60%)' }} opacity=".5" />
          </svg>
          <div className="absolute inset-0" style={{ background: LINER, clipPath: 'polygon(0 0, 100% 0, 53.4% 59.5%, 50% 64.5%, 46.6% 59.5%)', transform: 'rotateX(180deg)', transformOrigin: '50% 50%', backfaceVisibility: 'hidden' }} />
        </div>

        {/* the wax seal: this is the button that opens it */}
        <button
          type="button" onClick={openIt} aria-label="Open the envelope" disabled={open}
          className="absolute left-1/2 top-[60%] z-[6] grid h-[84px] w-[84px] -translate-x-1/2 -translate-y-1/2 place-items-center outline-none transition-all duration-500 focus-visible:ring-2 focus-visible:ring-[#7A1230] focus-visible:ring-offset-2 sm:h-[104px] sm:w-[104px]"
          style={{ opacity: open ? 0 : 1, transform: `translate(-50%,-50%) scale(${open ? 0.5 : 1})`, animation: open ? 'none' : 'seal-beat 2.2s ease-in-out infinite', filter: 'drop-shadow(0 5px 5px rgba(70,6,24,.5))' }}
        >
          <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden>
            <defs>
              <radialGradient id="seal-g" cx=".35" cy=".3" r=".85"><stop offset="0" stopColor="#E0496E" /><stop offset=".55" stopColor="#B01A45" /><stop offset="1" stopColor="#6E0E2A" /></radialGradient>
            </defs>
            <path d="M94.9 46.3 Q97.6 50.0 94.8 53.7 Q92.0 57.4 93.9 62.0 Q95.7 66.7 91.2 68.9 Q86.7 71.2 86.9 76.1 Q87.0 81.1 82.4 82.1 Q77.9 83.2 75.6 86.9 Q73.4 90.5 69.2 90.8 Q65.0 91.2 61.6 93.6 Q58.1 96.0 54.1 94.8 Q50.0 93.6 45.9 94.8 Q41.9 96.1 38.7 93.0 Q35.5 89.9 30.7 90.7 Q26.0 91.5 23.6 87.9 Q21.2 84.4 17.6 82.3 Q14.0 80.2 13.4 75.8 Q12.8 71.5 8.6 69.0 Q4.3 66.6 4.9 62.2 Q5.5 57.9 3.5 53.9 Q1.6 50.0 4.4 46.2 Q7.2 42.5 5.2 37.7 Q3.3 33.0 8.3 30.9 Q13.3 28.8 12.8 23.6 Q12.2 18.3 17.2 17.6 Q22.3 17.0 24.4 13.1 Q26.5 9.2 31.0 9.6 Q35.4 10.0 38.6 6.6 Q41.7 3.1 45.9 4.2 Q50.0 5.2 54.1 4.4 Q58.2 3.5 61.6 6.1 Q65.1 8.6 69.7 8.2 Q74.3 7.9 76.1 12.3 Q77.9 16.8 82.5 17.8 Q87.0 18.9 86.9 23.9 Q86.7 28.8 90.3 31.4 Q94.0 34.0 93.1 38.3 Q92.2 42.6 94.9 46.3 Z" fill="url(#seal-g)" />
            <circle cx="50" cy="50" r="31" fill="none" stroke="rgba(60,0,20,.45)" strokeWidth="2.2" />
            <circle cx="50" cy="50" r="33" fill="none" stroke="rgba(255,160,185,.35)" strokeWidth="1" />
          </svg>
          <span className="relative font-display text-[13px] font-semibold uppercase tracking-[0.14em] text-[#FBD3DE] sm:text-[15px]" style={{ textShadow: '0 1px 0 rgba(255,170,195,.5), 0 -1px 1px rgba(50,0,16,.7)' }}>Open</span>
        </button>
      </div>
    </div>
  );
}
