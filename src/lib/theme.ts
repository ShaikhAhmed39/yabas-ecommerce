import { useSyncExternalStore } from 'react';

/** Night mode and winter snow. Both are the visitor's own choice and are remembered on this device only. */
const THEME_KEY = 'yabas:theme';
const SNOW_KEY = 'yabas:snow';
const EVENT = 'yabas:look';

const read = (key: string): string | null => { try { return localStorage.getItem(key); } catch { return null; } };
const write = (key: string, value: string) => { try { localStorage.setItem(key, value); } catch { /* private mode */ } };

export const isDark = () => document.documentElement.classList.contains('dark');
export const isSnowOn = () => read(SNOW_KEY) === 'on';

/** Snow is only offered in the cold months: November to February. */
export const isWinter = () => { const m = new Date().getMonth(); return m >= 10 || m <= 1; };

function emit() { window.dispatchEvent(new Event(EVENT)); }

export function setDark(on: boolean) {
  document.documentElement.classList.toggle('dark', on);
  write(THEME_KEY, on ? 'dark' : 'light');
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', on ? '#0B0E1A' : '#FAF8F4');
  emit();
}
export function setSnow(on: boolean) { write(SNOW_KEY, on ? 'on' : 'off'); emit(); }

const subscribe = (cb: () => void) => { window.addEventListener(EVENT, cb); return () => window.removeEventListener(EVENT, cb); };
export const useDark = () => useSyncExternalStore(subscribe, isDark, () => false);
export const useSnow = () => useSyncExternalStore(subscribe, isSnowOn, () => false);
