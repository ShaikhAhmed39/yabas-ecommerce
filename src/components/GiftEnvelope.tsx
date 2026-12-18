import { useEffect, useRef, useState } from 'react';
import { go, shopHref } from '@/lib/router';

const FLAP = 'M0 0 H410 V30 A30.2 30.2 0 0 1 358.8 57.5 A30.2 30.2 0 0 1 307.5 85.0 A30.2 30.2 0 0 1 256.2 112.5 A30.2 30.2 0 0 1 205.0 140.0 A30.2 30.2 0 0 1 153.8 112.5 A30.2 30.2 0 0 1 102.5 85.0 A30.2 30.2 0 0 1 51.2 57.5 A30.2 30.2 0 0 1 0.0 30.0 Z';
const GOLD = '#D9B56E';

/** A burgundy paper envelope with a scalloped flap and a gold wax seal. Tap the seal to open it: the flap lifts, a letter slides out, and the shining button on the letter opens the shop. */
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
    <div ref={box} className="mx-auto w-full max-w-[560px] transition-[padding] duration-500 ease-out" style={{ paddingTop: open ? 'clamp(120px,31vw,185px)' : 24 }}>
      <div className="relative aspect-[1.82/1] w-full" style={{ filter: 'drop-shadow(0 16px 14px rgba(40,10,18,.35)) drop-shadow(0 2px 2px rgba(40,10,18,.3))' }}>
        {/* inside of the envelope (the lining) */}
        <div className="absolute inset-[1.5px] rounded-[3px] bg-[#4F1220]" />

        {/* the letter: old paper with torn edges, stains and ruled lines, written by hand */}
        <div
          className="absolute inset-x-[6%] z-[2] transition-transform duration-[1000ms] ease-[cubic-bezier(.3,.7,.2,1)] [--lh:25px] sm:[--lh:35px]"
          style={{ top: '4%', height: '96%', transform: open ? 'translateY(-70%)' : 'translateY(0)', transitionDelay: open ? '450ms' : '0ms', filter: 'drop-shadow(0 3px 6px rgba(30,15,0,.4))' }}
          aria-hidden={!open}
        >
          <svg width="0" height="0" className="absolute" aria-hidden>
            <defs>
              <filter id="paper-torn" x="-4%" y="-4%" width="108%" height="108%"><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="3" seed="2" result="t" /><feDisplacementMap in="SourceGraphic" in2="t" scale="9" xChannelSelector="R" yChannelSelector="G" /></filter>
              <filter id="paper-stain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".016" numOctaves="4" seed="5" /><feColorMatrix values="0 0 0 0 .45  0 0 0 0 .3  0 0 0 0 .12  0 0 0 1.7 -.62" /></filter>
              <filter id="paper-fibre" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="8" /><feColorMatrix values="0 0 0 0 .4  0 0 0 0 .28  0 0 0 0 .1  0 0 0 .5 -.12" /></filter>
            </defs>
          </svg>
          <div className="absolute inset-[3px] overflow-hidden" style={{ filter: 'url(#paper-torn)', background: 'radial-gradient(ellipse at 45% 38%, #F5E9C9 0%, #ECDDB2 55%, #D9C494 100%)', boxShadow: 'inset 0 0 28px rgba(125,85,30,.5)' }}>
            <svg className="absolute inset-0 h-full w-full" preserveAspectRatio="none" aria-hidden>
              <rect width="100%" height="100%" filter="url(#paper-stain)" opacity=".55" />
              <rect width="100%" height="100%" filter="url(#paper-fibre)" opacity=".8" />
            </svg>
          </div>
          <div
            className="relative flex h-full flex-col px-4 pb-3 pt-2 text-[#3A2818] sm:px-8 sm:pb-5 sm:pt-3"
            style={{ backgroundImage: 'repeating-linear-gradient(180deg, transparent 0 calc(var(--lh) - 1px), rgba(110,85,50,.32) calc(var(--lh) - 1px) var(--lh))', backgroundPosition: '0 8px', backgroundOrigin: 'content-box' }}
          >
            <p className="font-script text-[24px] font-bold leading-[var(--lh)] text-[#6E1226] sm:text-[32px]">Dear you,</p>
            <p className="font-script text-[17px] font-medium leading-[var(--lh)] sm:text-[24px]" style={{ transform: 'rotate(-.5deg)' }}>
              Buying for someone else? Pick a piece, tick gift wrap at checkout and write your message. We&apos;ll pack it with care. <span className="font-bold text-[#6E1226]">With love, Yaba&apos;s</span>
            </p>
            <a
              href={shopHref()} tabIndex={open ? 0 : -1}
              onClick={(e) => { e.preventDefault(); go(shopHref()); }}
              className="shine-btn relative mx-auto mt-auto inline-flex min-h-11 items-center justify-center overflow-hidden rounded-full px-8 text-[12px] font-bold uppercase tracking-[0.24em] text-[#3B2A10] outline-none focus-visible:ring-2 focus-visible:ring-[#6E1226] focus-visible:ring-offset-2 sm:min-h-[52px] sm:px-12 sm:text-[14px]"
              style={{ background: 'linear-gradient(180deg,#EBCD83 0%,#C39641 48%,#8F661F 100%)', border: '2.5px solid #6B4A14', boxShadow: 'inset 0 0 0 2px #D8B35E, inset 0 0 0 3px #7A5518, 0 5px 9px rgba(60,35,5,.45)', textShadow: '0 1px 0 rgba(255,236,170,.55)' }}
            >Explore now</a>
          </div>
        </div>

        {/* front of the envelope: three folded panels with faint creases and paper grain */}
        <svg viewBox="0 0 410 225" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 z-[3] h-full w-full" aria-hidden>
          <defs>
            <linearGradient id="ev-l" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#7C2234" /><stop offset="1" stopColor="#6A1A2B" /></linearGradient>
            <linearGradient id="ev-r" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7A2133" /><stop offset="1" stopColor="#681929" /></linearGradient>
            <linearGradient id="ev-b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#852739" /><stop offset="1" stopColor="#6E1C2D" /></linearGradient>
            <clipPath id="ev-panels"><path d="M0 0 L205 120 L0 225Z" /><path d="M410 0 L205 120 L410 225Z" /><path d="M0 225 L205 112 L410 225Z" /></clipPath>
            <filter id="ev-grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".7 .45" numOctaves="4" seed="9" result="n" /><feDiffuseLighting in="n" surfaceScale="1.6" diffuseConstant="1.05" lightingColor="#ffffff"><feDistantLight azimuth="225" elevation="58" /></feDiffuseLighting><feComponentTransfer><feFuncR type="linear" slope=".5" intercept="0" /><feFuncG type="linear" slope=".5" intercept="0" /><feFuncB type="linear" slope=".5" intercept="0" /></feComponentTransfer></filter>
          </defs>
          <path d="M0 0 L205 120 L0 225Z" fill="url(#ev-l)" />
          <path d="M410 0 L205 120 L410 225Z" fill="url(#ev-r)" />
          <path d="M0 225 L205 112 L410 225Z" fill="url(#ev-b)" />
          <g fill="none" strokeLinejoin="round">
            <path d="M0 225 L205 112 L410 225" stroke="rgba(255,190,200,.16)" strokeWidth=".9" />
            <path d="M0 0 L205 120 L0 225" stroke="rgba(30,0,8,.28)" strokeWidth=".9" />
            <path d="M410 0 L205 120 L410 225" stroke="rgba(30,0,8,.28)" strokeWidth=".9" />
          </g>
          <rect width="410" height="225" filter="url(#ev-grain)" clipPath="url(#ev-panels)" style={{ mixBlendMode: 'soft-light' }} opacity=".95" />
          <text x="205" y="209" textAnchor="middle" fontSize="15" fill={GOLD} style={{ fontFamily: '"Dancing Script", cursive', fontWeight: 500 }}>with love, for someone special</text>
        </svg>

        {/* the flap: scalloped edge, burgundy outside, patterned lining inside */}
        <div
          className="absolute inset-0 transition-transform duration-[800ms] ease-in-out"
          style={{ transformOrigin: '50% 0', transformStyle: 'preserve-3d', transform: `rotateX(${open ? 180 : 0}deg)`, zIndex: open ? 1 : 5 }}
        >
          <svg viewBox="0 0 410 225" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" style={{ backfaceVisibility: 'hidden', filter: 'drop-shadow(0 4px 3px rgba(30,0,8,.45))' }} aria-hidden>
            <defs>
              <clipPath id="ev-flap-clip"><path d={FLAP} /></clipPath>
              <linearGradient id="ev-f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8B2A3D" /><stop offset="1" stopColor="#7A2032" /></linearGradient>
            </defs>
            <path d={FLAP} fill="url(#ev-f)" />
            <path d={FLAP} fill="none" stroke="rgba(255,200,210,.28)" strokeWidth="1" />
            <rect width="410" height="225" filter="url(#ev-grain)" clipPath="url(#ev-flap-clip)" style={{ mixBlendMode: 'soft-light' }} opacity=".9" />
          </svg>
          <svg viewBox="0 0 410 225" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" style={{ backfaceVisibility: 'hidden', transform: 'rotateX(180deg)' }} aria-hidden>
            <defs>
              <pattern id="ev-liner" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="#5A1526" /><path d="M0 0H8" stroke="rgba(217,181,110,.35)" strokeWidth=".8" /><path d="M0 0V8" stroke="rgba(217,181,110,.35)" strokeWidth=".8" /></pattern>
            </defs>
            <path d={FLAP} fill="url(#ev-liner)" />
          </svg>
        </div>

        {/* the gold wax seal: this is the button that opens it */}
        <button
          type="button" onClick={openIt} aria-label="Open the envelope" disabled={open}
          className="absolute left-1/2 top-[61%] z-[6] grid h-[76px] w-[76px] -translate-x-1/2 -translate-y-1/2 place-items-center outline-none transition-all duration-500 focus-visible:ring-2 focus-visible:ring-[#D9B56E] focus-visible:ring-offset-2 sm:h-[108px] sm:w-[108px]"
          style={{ opacity: open ? 0 : 1, transform: `translate(-50%,-50%) scale(${open ? 0.5 : 1})`, animation: open ? 'none' : 'seal-beat 2.4s ease-in-out infinite', filter: 'drop-shadow(0 5px 4px rgba(25,0,6,.55))' }}
        >
          <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden>
            <defs>
              <radialGradient id="seal-g" cx=".35" cy=".28" r=".9"><stop offset="0" stopColor="#F0D38C" /><stop offset=".5" stopColor="#C9A058" /><stop offset="1" stopColor="#8A6428" /></radialGradient>
            </defs>
            <path d="M95.5 45.7 Q97.4 50.0 95.4 54.3 Q93.4 58.6 94.4 63.7 Q95.4 68.8 90.9 71.6 Q86.5 74.4 85.1 79.0 Q83.7 83.7 79.1 85.3 Q74.6 86.8 71.2 89.9 Q67.8 92.9 63.2 93.1 Q58.6 93.2 54.3 95.6 Q50.0 98.1 45.6 96.1 Q41.2 94.2 36.8 93.4 Q32.3 92.6 29.1 89.3 Q25.9 86.0 21.7 84.3 Q17.4 82.6 14.9 78.8 Q12.5 75.1 8.9 71.8 Q5.4 68.5 6.9 63.4 Q8.5 58.3 4.6 54.1 Q0.7 50.0 2.9 45.5 Q5.2 41.1 5.4 36.3 Q5.5 31.6 9.3 28.4 Q13.1 25.3 15.1 21.3 Q17.2 17.2 21.9 16.0 Q26.5 14.9 29.1 10.4 Q31.7 5.9 36.7 7.2 Q41.7 8.4 45.9 6.0 Q50.0 3.5 54.2 5.6 Q58.4 7.8 63.0 7.7 Q67.6 7.6 71.0 10.6 Q74.4 13.5 78.9 15.0 Q83.5 16.5 85.6 20.7 Q87.6 24.9 90.8 28.3 Q94.0 31.8 93.8 36.5 Q93.6 41.3 95.5 45.7 Z" fill="url(#seal-g)" />
            <circle cx="50" cy="50" r="33" fill="none" stroke="rgba(90,58,14,.55)" strokeWidth="2" />
            <circle cx="50" cy="50" r="35" fill="none" stroke="rgba(255,236,180,.45)" strokeWidth="1" />
            {/* heart with a small curl on each side, pressed into the wax */}
            <g fill="none" strokeLinecap="round" strokeLinejoin="round">
              <path d="M50 60 C38 51 36 41 42 38 C46 36 49 38 50 42 C51 38 54 36 58 38 C64 41 62 51 50 60Z" stroke="rgba(255,238,190,.55)" strokeWidth="3.4" />
              <path d="M50 60 C38 51 36 41 42 38 C46 36 49 38 50 42 C51 38 54 36 58 38 C64 41 62 51 50 60Z" stroke="rgba(92,58,12,.9)" strokeWidth="2.2" />
              <path d="M36 58 C30 56 29 50 33 49 M64 58 C70 56 71 50 67 49" stroke="rgba(92,58,12,.75)" strokeWidth="1.6" />
              <path d="M44 66 H56" stroke="rgba(92,58,12,.7)" strokeWidth="1.4" />
            </g>
          </svg>
          <span className="relative mt-[44%] font-sans text-[8px] font-semibold uppercase tracking-[0.22em] text-[#5A3A0E] sm:text-[9px]" style={{ textShadow: '0 1px 0 rgba(255,236,180,.55)' }}>Open</span>
        </button>
      </div>
    </div>
  );
}
