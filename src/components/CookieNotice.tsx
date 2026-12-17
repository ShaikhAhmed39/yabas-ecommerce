import { useEffect, useState } from 'react';
import { getConsent, setConsent, REOPEN } from '@/lib/analytics';

/** Asks before any visitor statistics are collected. Nothing from Google loads until Accept. */
export function CookieNotice() {
  const [open, setOpen] = useState(() => getConsent() === null);
  useEffect(() => {
    const on = () => setOpen(true);
    window.addEventListener(REOPEN, on);
    return () => window.removeEventListener(REOPEN, on);
  }, []);
  if (!open) return null;
  const choose = (v: 'granted' | 'denied') => { setConsent(v); setOpen(false); };
  const btn = 'min-h-11 flex-1 rounded px-5 font-display text-xs tracking-[0.12em] sm:flex-none';
  return (
    <div role="dialog" aria-label="Cookie choices" className="safe-bottom fixed inset-x-3 bottom-20 z-[70] mx-auto max-w-xl rounded-lg border border-gold-500/50 bg-cream-50 p-4 shadow-xl lg:bottom-4">
      <p className="text-sm leading-6 text-ink/80">
        We would like to count visits with Google Analytics to see which pieces people like. It uses cookies and never sees your name, phone or address. Your shopping works either way.{' '}
        <a href="/privacy-policy" className="text-onyx-300 underline underline-offset-4">Privacy Policy</a>
      </p>
      <div className="mt-3 flex gap-3">
        <button onClick={() => choose('denied')} className={`${btn} border-2 border-onyx-300 text-onyx-300`}>DECLINE</button>
        <button onClick={() => choose('granted')} className={`${btn} bg-onyx-300 text-gold-200`}>ACCEPT</button>
      </div>
    </div>
  );
}
