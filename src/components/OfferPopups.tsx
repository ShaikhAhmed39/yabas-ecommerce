import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Copy, Gift, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useCart } from '@/context/CartContext';
import { go } from '@/lib/router';
import { money } from '@/lib/orders';

export interface SitePopup {
  kind: 'coupon' | 'gift'; active: boolean; delay_seconds: number; frequency: 'once' | 'daily' | 'always';
  eyebrow: string; heading: string; message: string; small_print: string; coupon_code: string | null;
  button_text: string; button_link: string; spend_over: number | null; gift_name: string; ends_on: string | null;
}

const KEY = (k: string) => `yabas:popup:${k}`;
export const OFFER_CODE_KEY = 'yabas:offer-code';

/** Has this visitor already seen it recently enough? Storage can be blocked, then it simply shows. */
function alreadySeen(p: SitePopup): boolean {
  if (p.frequency === 'always') return false;
  try {
    const t = Number(localStorage.getItem(KEY(p.kind)));
    if (!t) return false;
    return p.frequency === 'once' ? true : Date.now() - t < 24 * 3600 * 1000;
  } catch { return false; }
}
const markSeen = (k: string) => { try { localStorage.setItem(KEY(k), String(Date.now())); } catch { /* storage blocked */ } };

/** An offer that has passed its end date must never show. Dates are India time. */
const ended = (p: SitePopup) => Boolean(p.ends_on) && Date.now() > new Date(`${p.ends_on}T23:59:59+05:30`).getTime();

export function OfferPopups() {
  const { totalPrice } = useCart();
  const [rows, setRows] = useState<SitePopup[]>([]);
  const [open, setOpen] = useState<SitePopup | null>(null);
  const [copied, setCopied] = useState(false);
  const shown = useRef(new Set<string>());
  const openRef = useRef<SitePopup | null>(null);
  openRef.current = open;
  const closeBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let live = true;
    void supabase.from('site_popups').select('*').eq('active', true).then(({ data, error }) => {
      if (live && !error && data) setRows(data as SitePopup[]);
    });
    return () => { live = false; };
  }, []);

  // each popup waits its own delay; only one is on screen at a time
  useEffect(() => {
    const timers = rows
      .filter((p) => !ended(p) && !alreadySeen(p) && (p.kind === 'gift' ? Boolean(p.spend_over && p.heading) : Boolean(p.heading)))
      .sort((a, b) => (a.kind === 'coupon' ? -1 : 1) - (b.kind === 'coupon' ? -1 : 1))
      .map((p) => window.setTimeout(() => {
        if (openRef.current || shown.current.has(p.kind) || alreadySeen(p)) return;
        shown.current.add(p.kind); markSeen(p.kind); setOpen(p);
      }, Math.max(0, p.delay_seconds) * 1000));
    return () => timers.forEach(window.clearTimeout);
  }, [rows, open]);

  const close = useCallback(() => { setOpen(null); setCopied(false); }, []);
  useEffect(() => {
    if (!open) return;
    closeBtn.current?.focus();
    const on = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [open, close]);

  if (!open) return null;
  const p = open;
  const code = p.coupon_code;
  const saveCode = () => { if (code) try { sessionStorage.setItem(OFFER_CODE_KEY, code); } catch { /* ignore */ } };
  const copy = async () => {
    if (!code) return;
    saveCode();
    try { await navigator.clipboard.writeText(code); setCopied(true); } catch { setCopied(false); }
  };
  const goTo = () => { saveCode(); close(); go(p.button_link || '/shop'); };
  const gap = p.kind === 'gift' && p.spend_over && totalPrice > 0 ? p.spend_over - totalPrice : null;

  return (
    <div className="fixed inset-0 z-[70] grid place-items-center bg-black/55 px-4" onClick={close}>
      <div role="dialog" aria-modal="true" aria-labelledby="offer-title" onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[360px] rounded-2xl border border-cream-400 bg-cream-100 px-6 pb-5 pt-9 text-center shadow-2xl">
        <button ref={closeBtn} onClick={close} aria-label="Close" className="absolute right-1.5 top-1.5 grid h-11 w-11 place-items-center rounded-full text-onyx-300 hover:bg-cream-200">
          <X size={20} aria-hidden />
        </button>
        {p.kind === 'gift' && <span className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full bg-onyx-300 text-gold-200"><Gift size={22} aria-hidden /></span>}
        {p.eyebrow && <p className="font-display text-[11px] tracking-[0.2em] text-gold-600">{p.eyebrow}</p>}
        <h2 id="offer-title" className="mt-2 font-serif text-[28px] leading-tight text-onyx-300">{p.heading}</h2>
        {p.message && <p className="mt-2 text-sm leading-6 text-ink/75">{p.message}</p>}
        {p.kind === 'coupon' && code && (
          <div className="mt-4 flex items-center justify-between gap-3 rounded-lg border-2 border-dashed border-gold-600 bg-white px-4 py-2">
            <span className="font-mono text-lg font-semibold tracking-widest text-onyx-300">{code}</span>
            <button onClick={copy} className="inline-flex min-h-11 items-center gap-1.5 px-2 text-sm font-medium text-onyx-300 underline underline-offset-4">
              {copied ? <><Check size={16} aria-hidden /> Copied</> : <><Copy size={16} aria-hidden /> Copy code</>}
            </button>
          </div>
        )}
        {gap !== null && (
          <div className="mt-4 text-left" aria-live="polite">
            <div className="h-2 overflow-hidden rounded-full bg-cream-300"><div className="h-full rounded-full bg-gold-600" style={{ width: `${Math.min(100, Math.round((totalPrice / (p.spend_over ?? 1)) * 100))}%` }} /></div>
            <p className="mt-1.5 text-xs text-ink/70">{gap > 0 ? `Your bag: ${money(totalPrice)}. Add ${money(gap)} more to get your gift.` : `Your bag is ${money(totalPrice)}. Your gift is included.`}</p>
          </div>
        )}
        <button onClick={goTo} className="mt-5 min-h-12 w-full rounded-lg bg-onyx-300 px-6 font-display text-sm tracking-[0.12em] text-gold-200">{p.button_text || 'SHOP NOW'}</button>
        <button onClick={close} className="mt-1 min-h-11 w-full text-sm text-ink/60">{p.kind === 'gift' ? 'Close' : 'No thanks'}</button>
        {p.small_print && <p className="mt-1 text-xs leading-5 text-ink/55">{p.small_print}</p>}
      </div>
    </div>
  );
}
