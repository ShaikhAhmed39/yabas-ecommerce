// Cloudflare Turnstile: a free, mostly invisible "are you a person?" check.
// Supabase (Authentication -> Attack Protection) verifies the token we send. Until that switch is on, the token is simply ignored.
export const TURNSTILE_SITE_KEY = (import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined) || '0x4AAAAAAGYLLgvHDafI9LPE';
const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

export type TurnstileApi = {
  render: (el: HTMLElement, o: Record<string, unknown>) => string;
  remove: (id: string) => void;
  reset: (id: string) => void;
};
type Api = TurnstileApi;
export const turnstileApi = () => (window as unknown as { turnstile?: Api }).turnstile;

let loading: Promise<void> | null = null;
export function loadTurnstile(): Promise<void> {
  if (turnstileApi()) return Promise.resolve();
  if (!loading) {
    loading = new Promise<void>((resolve, reject) => {
      const s = document.createElement('script');
      s.src = SCRIPT; s.async = true;
      s.onload = () => resolve();
      s.onerror = () => { loading = null; reject(new Error('load')); };
      document.head.appendChild(s);
    });
  }
  return loading;
}

function attempt(visible: boolean, timeoutMs: number): Promise<string | undefined> {
  const t = turnstileApi();
  if (!t) return Promise.resolve(undefined);
  return new Promise<string | undefined>((resolve) => {
    const wrap = document.createElement('div');
    const box = document.createElement('div');
    if (visible) {
      // A clear "quick check" card in the middle of the screen, above everything else.
      wrap.style.cssText = 'position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;background:rgba(22,19,15,.55);padding:16px';
      const card = document.createElement('div');
      card.style.cssText = 'background:#fff;border-radius:12px;padding:20px;width:100%;max-width:340px;font-family:system-ui,sans-serif;color:#16130F';
      const msg = document.createElement('p');
      msg.textContent = 'One quick security check';
      msg.style.cssText = 'margin:0 0 12px;font-weight:600;font-size:15px';
      const cancel = document.createElement('button');
      cancel.textContent = 'Cancel';
      cancel.style.cssText = 'margin-top:12px;min-height:40px;width:100%;border:1px solid rgba(22,19,15,.3);background:#fff;border-radius:6px;font-size:14px;cursor:pointer';
      cancel.onclick = () => finish(undefined);
      card.append(msg, box, cancel);
      wrap.appendChild(card);
    } else {
      wrap.style.cssText = 'position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:2147483000';
      wrap.appendChild(box);
    }
    document.body.appendChild(wrap);
    let id = '';
    let done = false;
    const finish = (token?: string) => {
      if (done) return; done = true;
      clearTimeout(timer);
      try { if (id) t.remove(id); } catch { /* already gone */ }
      wrap.remove();
      resolve(token);
    };
    const timer = setTimeout(() => finish(undefined), timeoutMs);
    try {
      id = t.render(box, {
        sitekey: TURNSTILE_SITE_KEY,
        appearance: visible ? 'always' : 'interaction-only',
        callback: (token: string) => finish(token),
        'error-callback': (code: unknown) => { console.warn('Turnstile error', code); finish(undefined); },
        'timeout-callback': () => finish(undefined),
      });
    } catch { finish(undefined); }
  });
}

/**
 * Returns a one-time token, or undefined when the check cannot run (offline, blocked by an ad-blocker, slow network).
 * First tries silently; if that does not finish in a few seconds, shows a clear "tick the box" card.
 */
export async function getTurnstileToken(): Promise<string | undefined> {
  if (typeof window === 'undefined' || !navigator.onLine) return undefined;
  try { await loadTurnstile(); } catch { return undefined; }
  const quiet = await attempt(false, 8000);
  if (quiet) return quiet;
  return attempt(true, 90000);
}

/** Friendly text when Supabase says the check failed. */
export function captchaFriendly(message: string | null | undefined): string | null {
  if (message && /captcha/i.test(message)) return 'We could not confirm you are a person. Please turn off any ad-blocker for this site, refresh the page and try again.';
  return message ?? null;
}
