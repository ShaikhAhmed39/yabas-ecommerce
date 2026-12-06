export interface Banner {
  id: string; sort_order: number; active: boolean;
  desktop_url: string; mobile_url: string | null; video_url?: string | null; alt: string; link_url: string;
}

const KEY = 'yabas:banners:v1';

/** Only same-site paths or https links are ever followed. */
export function safeLink(u: string): string {
  const t = (u ?? '').trim();
  return /^\/(?!\/)/.test(t) || /^https:\/\//.test(t) ? t : '/shop';
}

export function readBannerCache(): Banner[] {
  try {
    const v = JSON.parse(window.localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(v) ? v.filter((b): b is Banner => typeof b?.desktop_url === 'string' && b.desktop_url.startsWith('https://')) : [];
  } catch { return []; }
}
export function writeBannerCache(list: Banner[]) {
  try { window.localStorage.setItem(KEY, JSON.stringify(list.slice(0, 8))); } catch { /* storage blocked: fine */ }
}

/** Cloudinary squeezes pictures and videos while delivering them (right format, right quality, never wider than needed).
 *  Links that are not Cloudinary are returned unchanged. The caller falls back to the original link if this one fails. */
export function optimizeMedia(url: string, kind: 'image' | 'video', width = kind === 'video' ? 1280 : 1920): string {
  const m = url.match(/^(https:\/\/res\.cloudinary\.com\/[^/]+\/(?:image|video)\/upload\/)(.+)$/);
  if (!m || /^(?:[a-z]+_[^/,]+,?)+\//.test(m[2]) && /(?:^|,)(?:f_|q_)auto/.test(m[2])) return url;
  return `${m[1]}f_auto,q_auto,w_${width},c_limit/${m[2]}`;
}
