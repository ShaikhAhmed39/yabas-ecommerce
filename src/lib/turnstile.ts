// Cloudflare Turnstile: a free, mostly invisible "are you a person?" check.
// Supabase (Authentication -> Attack Protection) verifies the token we send. Until that switch is on, the token is simply ignored.
const SITE_KEY = (import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined) || '0x4AAAAAAGYLLgvHDafI9LPE';
const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

type Api = {
  render: (el: HTMLElement, o: Record<string, unknown>) => string;
  remove: (id: string) => void;
};
const api = () => (window as unknown as { turnstile?: Api }).turnstile;

let loading: Promise<void> | null = null;
function loadScript(): Promise<void> {
  if (api()) return Promise.resolve();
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

/**
 * Returns a one-time token, or undefined when the check cannot run (offline, blocked by an ad-blocker, slow network).
 * The widget stays invisible unless Cloudflare needs the visitor to tick a box; then a small box shows at the bottom of the screen.
 */
export async function getTurnstileToken(timeoutMs = 25000): Promise<string | undefined> {
  if (typeof window === 'undefined' || !navigator.onLine) return undefined;
  try { await loadScript(); } catch { return undefined; }
  const t = api();
  if (!t) return undefined;
  return new Promise<string | undefined>((resolve) => {
    const box = document.createElement('div');
    box.style.cssText = 'position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:2147483000';
    document.body.appendChild(box);
    let id = '';
    let done = false;
    const finish = (token?: string) => {
      if (done) return; done = true;
      clearTimeout(timer);
      try { if (id) t.remove(id); } catch { /* already gone */ }
      box.remove();
      resolve(token);
    };
    const timer = setTimeout(() => finish(undefined), timeoutMs);
    try {
      id = t.render(box, {
        sitekey: SITE_KEY,
        appearance: 'interaction-only',
        callback: (token: string) => finish(token),
        'error-callback': () => finish(undefined),
        'timeout-callback': () => finish(undefined),
      });
    } catch { finish(undefined); }
  });
}

/** Friendly text when Supabase says the check failed. */
export function captchaFriendly(message: string | null | undefined): string | null {
  if (message && /captcha/i.test(message)) return 'We could not confirm you are a person. Please turn off any ad-blocker for this site, refresh the page and try again.';
  return message ?? null;
}
