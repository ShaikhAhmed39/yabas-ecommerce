import type { Product } from '@/types';

/** Google Analytics 4 Measurement ID. This is a public ID (it is visible on every site that uses GA). */
export const GA_ID = 'G-SP27P6B0RR';
const KEY = 'yabas:consent';
const CHANGED = 'yabas:consent-changed';

export type Consent = 'granted' | 'denied' | null;

type W = Window & { dataLayer?: unknown[]; gtag?: (...a: unknown[]) => void };

export function getConsent(): Consent {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'granted' || v === 'denied' ? v : null;
  } catch { return null; }
}

let loaded = false;

/** Loads Google's script. Only ever called after the visitor taps Accept. */
function load() {
  if (loaded || typeof document === 'undefined') return;
  loaded = true;
  const w = window as W;
  w.dataLayer = w.dataLayer || [];
  // Google's tag needs the special `arguments` object here, not a normal array
  // eslint-disable-next-line prefer-rest-params
  w.gtag = function () { (w.dataLayer as unknown[]).push(arguments); };
  w.gtag('js', new Date());
  w.gtag('config', GA_ID, { send_page_view: false, anonymize_ip: true });
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  document.head.appendChild(s);
}

export function setConsent(v: 'granted' | 'denied') {
  try { localStorage.setItem(KEY, v); } catch { /* storage blocked: choice lasts until the page closes */ }
  if (v === 'granted') {
    load();
    // count the page they are on right now
    track('page_view', { page_path: window.location.pathname, page_title: document.title });
  }
  else if (loaded) {
    // switching off: tell Google to stop collecting and drop its cookies
    (window as unknown as Record<string, unknown>)[`ga-disable-${GA_ID}`] = true;
    document.cookie.split(';').forEach((c) => {
      const n = c.split('=')[0].trim();
      if (n === '_ga' || n.startsWith('_ga_')) document.cookie = `${n}=; Max-Age=0; path=/; domain=${location.hostname.replace(/^www\./, '.')}`;
    });
  }
  window.dispatchEvent(new Event(CHANGED));
}

/** Start tracking on page load if the visitor accepted earlier. */
export function initAnalytics() { if (getConsent() === 'granted') load(); }

export function track(event: string, params: Record<string, unknown> = {}) {
  if (getConsent() !== 'granted') return;
  const w = window as W;
  if (w.gtag) w.gtag('event', event, params);
}

/** Only product facts. Never names, phones, e-mails or addresses. */
export const gaItem = (p: Product, quantity = 1) => ({
  item_id: p.id, item_name: p.title, price: p.selling_price, item_category: p.category, quantity,
});

export const REOPEN = 'yabas:consent-reopen';
