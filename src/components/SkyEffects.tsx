import { useEffect, useRef } from 'react';
import { useDark, useSnow } from '@/lib/theme';

/** Night: a still sky of softly twinkling stars with a shooting star now and then.
 *  Snow: small flakes drifting down, in the day shop and the night shop.
 *  One light canvas on top of the page that never takes a tap or click. It stops when the tab is hidden or the
 *  visitor has asked for less motion (stars stay still, snow is not shown). Fewer particles on slow phones. */
export function SkyEffects() {
  const dark = useDark();
  const snow = useSnow();
  const ref = useRef<HTMLCanvasElement>(null);
  const reduce = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wantSnow = snow && !reduce;
  const on = dark || wantSnow;

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !on) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const slow = (navigator.hardwareConcurrency ?? 4) <= 2;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = 0;
    let h = 0;
    const resize = () => {
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    // a soft round flake, drawn once and stamped many times (cheap)
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 32;
    const sctx = sprite.getContext('2d')!;
    const grad = sctx.createRadialGradient(16, 16, 0, 16, 16, 15);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.45, 'rgba(255,255,255,.85)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    sctx.fillStyle = grad; sctx.fillRect(0, 0, 32, 32);
    // in the day shop the page is ivory, so flakes get a faint cool-blue shadow to stay visible
    const daySprite = document.createElement('canvas');
    daySprite.width = daySprite.height = 32;
    const dctx = daySprite.getContext('2d')!;
    const dgrad = dctx.createRadialGradient(16, 16, 0, 16, 16, 15);
    dgrad.addColorStop(0, 'rgba(120,150,195,.95)');
    dgrad.addColorStop(0.5, 'rgba(150,175,210,.7)');
    dgrad.addColorStop(1, 'rgba(150,175,210,0)');
    dctx.fillStyle = dgrad; dctx.fillRect(0, 0, 32, 32);

    const starCount = dark ? Math.round((w * h) / (slow ? 16000 : 9000)) : 0;
    const stars = Array.from({ length: starCount }, () => ({
      x: Math.random() * w, y: Math.random() * h, r: 0.5 + Math.random() * 1.1,
      a: 0.35 + Math.random() * 0.55, sp: 0.6 + Math.random() * 1.6, ph: Math.random() * 6.28,
      gold: Math.random() < 0.25,
    }));
    const flakeCount = wantSnow ? (slow ? 35 : Math.min(90, Math.round(w / 12))) : 0;
    const flakes = Array.from({ length: flakeCount }, () => ({
      x: Math.random() * w, y: Math.random() * h, s: 3 + Math.random() * 7,
      v: 18 + Math.random() * 34, sw: 8 + Math.random() * 22, ph: Math.random() * 6.28, sp: 0.4 + Math.random() * 0.8,
      a: 0.5 + Math.random() * 0.5,
    }));
    type Shoot = { x: number; y: number; vx: number; vy: number; life: number };
    let shoot: Shoot | null = null;
    let nextShoot = performance.now() + 3000 + Math.random() * 4000;

    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const draw = (now: number, dt: number) => {
      ctx.clearRect(0, 0, w, h);
      const t = now / 1000;
      for (const s of stars) {
        const tw = reduce ? 0.8 : 0.55 + 0.45 * Math.sin(t * s.sp + s.ph);
        ctx.globalAlpha = s.a * tw;
        ctx.fillStyle = s.gold ? '#F3E3B5' : '#FFFFFF';
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.2832); ctx.fill();
      }
      if (dark && !reduce) {
        if (!shoot && now > nextShoot) {
          const fromLeft = Math.random() < 0.5;
          shoot = { x: fromLeft ? Math.random() * w * 0.5 : w * (0.5 + Math.random() * 0.5), y: Math.random() * h * 0.35, vx: (fromLeft ? 1 : -1) * (520 + Math.random() * 240), vy: 300 + Math.random() * 180, life: 0 };
        }
        if (shoot) {
          shoot.life += dt; shoot.x += shoot.vx * dt; shoot.y += shoot.vy * dt;
          const len = 110;
          const k = Math.hypot(shoot.vx, shoot.vy);
          const tx = shoot.x - (shoot.vx / k) * len; const ty = shoot.y - (shoot.vy / k) * len;
          const fade = Math.max(0, 1 - shoot.life / 1.1);
          const g = ctx.createLinearGradient(tx, ty, shoot.x, shoot.y);
          g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, `rgba(255,244,214,${0.95 * fade})`);
          ctx.globalAlpha = 1; ctx.strokeStyle = g; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(shoot.x, shoot.y); ctx.stroke();
          if (shoot.life > 1.1 || shoot.x < -50 || shoot.x > w + 50 || shoot.y > h + 50) { shoot = null; nextShoot = now + 7000 + Math.random() * 9000; }
        }
      }
      const img = dark ? sprite : daySprite;
      for (const f of flakes) {
        f.y += f.v * dt; f.ph += f.sp * dt;
        const x = f.x + Math.sin(f.ph) * f.sw;
        if (f.y > h + 10) { f.y = -10; f.x = Math.random() * w; }
        ctx.globalAlpha = f.a;
        ctx.drawImage(img, x - f.s / 2, f.y - f.s / 2, f.s, f.s);
      }
      ctx.globalAlpha = 1;
    };
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      acc += dt;
      if (document.hidden || acc < 1 / 30) return; // about 30 frames a second is plenty and easy on batteries
      draw(now, acc); acc = 0;
    };
    if (reduce && !wantSnow) draw(performance.now(), 0); // stars stand still
    else raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); ctx.clearRect(0, 0, w, h); };
  }, [on, dark, wantSnow, reduce]);

  if (!on) return null;
  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-[35]" />;
}
