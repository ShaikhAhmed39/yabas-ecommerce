import { useEffect, useRef } from 'react';
import { loadTurnstile, turnstileApi, TURNSTILE_SITE_KEY } from '@/lib/turnstile';

/**
 * The visible "Verify you are human" box shown inside the sign-in / sign-up form.
 * onToken(token) when the check passes, onToken(null) when it expires or fails, onUnavailable() if it cannot load at all
 * (ad-blocker, offline). Change `resetKey` to get a fresh check after each attempt (a token works only once).
 */
export function TurnstileBox({ onToken, onUnavailable, resetKey }: { onToken: (t: string | null) => void; onUnavailable: () => void; resetKey: number }) {
  const holder = useRef<HTMLDivElement>(null);
  const cb = useRef({ onToken, onUnavailable });
  cb.current = { onToken, onUnavailable };

  useEffect(() => {
    let id = '';
    let dead = false;
    cb.current.onToken(null);
    void loadTurnstile().then(() => {
      const api = turnstileApi();
      if (dead || !api || !holder.current) { if (!dead) cb.current.onUnavailable(); return; }
      try {
        id = api.render(holder.current, {
          sitekey: TURNSTILE_SITE_KEY,
          size: 'flexible',
          theme: 'light',
          callback: (t: string) => cb.current.onToken(t),
          'expired-callback': () => cb.current.onToken(null),
          'timeout-callback': () => cb.current.onToken(null),
          'error-callback': (code: unknown) => { console.warn('Turnstile error', code); cb.current.onUnavailable(); },
        });
      } catch { cb.current.onUnavailable(); }
    }).catch(() => { if (!dead) cb.current.onUnavailable(); });
    return () => { dead = true; try { if (id) turnstileApi()?.remove(id); } catch { /* gone */ } };
  }, [resetKey]);

  return <div ref={holder} className="min-h-[65px]" />;
}
