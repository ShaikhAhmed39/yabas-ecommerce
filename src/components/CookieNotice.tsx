import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { getConsent, setConsent, REOPEN } from '@/lib/analytics';

/** Asks before any visitor statistics are collected. Nothing from Google loads until Accept. */
export function CookieNotice() {
  const [open, setOpen] = useState(() => getConsent() === null);
  useEffect(() => {
    const on = () => setOpen(true);
    window.addEventListener(REOPEN, on);
    return () => window.removeEventListener(REOPEN, on);
  }, []);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [open]);
  if (!open) return null;
  const choose = (v: 'granted' | 'denied') => { setConsent(v); setOpen(false); };
  return (
    <div
      role="dialog" aria-labelledby="cookie-title"
      className="fixed inset-x-3 bottom-[4.75rem] z-[70] rounded-lg border border-gold-500/40 bg-cream-50 p-5 pr-12 shadow-[0_12px_40px_-12px_rgba(20,15,5,0.35)] sm:inset-x-auto sm:left-5 sm:w-[380px] lg:bottom-5"
    >
      {/* closing with the cross sends nothing to Google; we simply ask again next visit */}
      <button
        type="button" onClick={() => setOpen(false)} aria-label="Close"
        className="absolute right-2 top-2 grid h-10 w-10 place-items-center rounded-full text-ink/60 transition-colors hover:text-ink [@media(hover:hover)]:hover:bg-black/5"
      ><X className="h-5 w-5" aria-hidden /></button>
      <p id="cookie-title" className="font-display text-base tracking-wide text-onyx-300">Cookies</p>
      <p className="mt-1.5 text-[13.5px] leading-6 text-ink/70">
        May we use Google Analytics to count visits and see which pieces you like? It never sees your name, phone or address. Shopping works the same either way.{' '}
        <a href="/privacy-policy" className="text-onyx-300 underline underline-offset-4">Read more</a>
      </p>
      <div className="mt-4 flex items-center gap-3">
        <button onClick={() => choose('granted')} className="min-h-11 flex-1 rounded bg-onyx-300 px-5 font-display text-xs tracking-[0.14em] text-gold-200 transition-opacity hover:opacity-90">ACCEPT</button>
        <button onClick={() => choose('denied')} className="min-h-11 flex-1 rounded border border-onyx-300/40 px-5 font-display text-xs tracking-[0.14em] text-onyx-300 transition-colors hover:border-onyx-300">DECLINE</button>
      </div>
    </div>
  );
}
