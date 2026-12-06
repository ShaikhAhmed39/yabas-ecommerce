import { useCallback, useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Eye, EyeOff, Trash2 } from 'lucide-react';
import { JewelLoader } from '@/components/JewelLoader';
import { supabase } from '@/lib/supabase';
import { errorMessage } from '@/lib/api';
import { collectionHref, productHref } from '@/lib/router';
import { uploadToR2 } from '@/utils/r2Upload';
import { Card, Field, Notice, btnDanger, btnGhost, btnPrimary, inputCls } from '@/components/admin/AdminUI';
import type { Banner } from '@/lib/banners';

/** Resize to at most `maxW` wide and encode as WebP, keeping the picture's own shape (no padding, no crop). */
async function toWebp(file: File, maxW = 2200): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, maxW / bmp.width);
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Could not read that picture.'))), 'image/webp', 0.88));
}

async function uploadBanner(file: File): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('Use a JPG, PNG or WebP picture.');
  if (file.size > 25 * 1024 * 1024) throw new Error('That picture is larger than 25 MB.');
  const blob = await toWebp(file);
  const asFile = new File([blob], 'banner.webp', { type: 'image/webp' });
  try { const [u] = await uploadToR2([asFile]); if (u) return u; } catch { /* fall through to Supabase Storage */ }
  const path = `banner-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.webp`;
  const { error } = await supabase.storage.from('product-images').upload(path, blob, { contentType: 'image/webp', upsert: false });
  if (error) throw error;
  return supabase.storage.from('product-images').getPublicUrl(path).data.publicUrl;
}

interface LinkChoice { label: string; value: string }

export function BannersPanel() {
  const [rows, setRows] = useState<Banner[] | null>(null);
  const [links, setLinks] = useState<LinkChoice[]>([{ label: 'Shop: all jewellery', value: '/shop' }]);
  const [err, setErr] = useState<string | null>(null);
  const [okMsg, setOkMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [desktop, setDesktop] = useState<File | null>(null);
  const [mobile, setMobile] = useState<File | null>(null);
  const [alt, setAlt] = useState('');
  const [link, setLink] = useState('/shop');
  const [custom, setCustom] = useState('');

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('hero_banners').select('*').order('sort_order').order('created_at');
    if (error) { setErr(/hero_banners/.test(error.message) ? 'The banners feature is not switched on yet. Ask Claude to switch it on.' : errorMessage(error)); setRows([]); return; }
    setRows((data ?? []) as Banner[]);
  }, []);

  useEffect(() => {
    void load();
    void (async () => {
      const { data } = await supabase.from('products').select('id,slug,title,category').order('title');
      const cats = [...new Set((data ?? []).map((p: { category: string | null }) => p.category).filter(Boolean))] as string[];
      setLinks([
        { label: 'Shop: all jewellery', value: '/shop' },
        ...cats.map((c) => ({ label: `Collection: ${c}`, value: collectionHref(c) })),
        ...(data ?? []).map((p: { id: string; slug: string | null; title: string }) => ({ label: `Product: ${p.title}`, value: productHref(p) })),
      ]);
    })();
  }, [load]);

  const add = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(null); setOkMsg(null);
    if (!desktop) return setErr('Choose the computer (wide) picture first.');
    const target = link === '__custom' ? custom.trim() : link;
    if (!/^\/(?!\/)|^https:\/\//.test(target)) return setErr('The link must start with / (a page on your shop) or https://');
    if (alt.trim().length < 5) return setErr('Describe the picture in a few words, for example: Bridal necklaces with teardrop stones.');
    setBusy(true);
    try {
      const d = await uploadBanner(desktop);
      const m = mobile ? await uploadBanner(mobile) : null;
      const order = (rows ?? []).reduce((a, r) => Math.max(a, r.sort_order), 0) + 1;
      const { error } = await supabase.from('hero_banners').insert({ desktop_url: d, mobile_url: m, alt: alt.trim(), link_url: target, sort_order: order, active: true });
      if (error) throw error;
      setDesktop(null); setMobile(null); setAlt(''); setOkMsg('Banner added. Open your home page to see it.');
      (document.getElementById('banner-desktop') as HTMLInputElement | null)?.setAttribute('value', '');
      await load();
    } catch (e2) { setErr(errorMessage(e2, 'Could not add the banner.')); }
    finally { setBusy(false); }
  };

  const patch = async (id: string, change: Partial<Banner>) => {
    setErr(null);
    const { error } = await supabase.from('hero_banners').update(change).eq('id', id);
    if (error) setErr(errorMessage(error)); else await load();
  };
  const move = async (i: number, d: number) => {
    if (!rows) return; const j = i + d; if (j < 0 || j >= rows.length) return;
    const a = rows[i], b = rows[j];
    const [r1, r2] = await Promise.all([
      supabase.from('hero_banners').update({ sort_order: j + 1 }).eq('id', a.id),
      supabase.from('hero_banners').update({ sort_order: i + 1 }).eq('id', b.id),
    ]);
    if (r1.error || r2.error) setErr(errorMessage(r1.error ?? r2.error)); else await load();
  };
  const remove = async (id: string) => {
    if (!window.confirm('Remove this banner?')) return;
    const { error } = await supabase.from('hero_banners').delete().eq('id', id);
    if (error) setErr(errorMessage(error)); else await load();
  };

  if (!rows) return <div className="grid place-items-center py-16"><JewelLoader size={40} className="text-gold-600" label="Loading banners" /></div>;

  return (
    <div className="space-y-4">
      {err && <Notice kind="error">{err}</Notice>}
      {okMsg && <Notice kind="ok">{okMsg}</Notice>}
      <Card title="Clickable home banners">
        <p className="text-sm leading-6 text-ink/75">These are the big pictures at the top of your home page. Each one opens the page you choose when a customer taps it. Make each picture in Canva or Gemini with the words and a Shop now button already on it. With no banners here, the home page shows the original hero.</p>
        <p className="mt-2 text-sm leading-6 text-ink/75">Sizes that work well: computer 1920 × 800 px, phone 1080 × 1350 px. Keep the words away from the edges.</p>
      </Card>

      <Card title="Add a banner">
        <form onSubmit={add} className="space-y-3">
          <Field label="Computer picture (wide)"><input id="banner-desktop" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setDesktop(e.target.files?.[0] ?? null)} className={inputCls + ' py-2'} /></Field>
          <Field label="Phone picture (tall)" hint="Optional. Without it phones show the computer picture."><input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setMobile(e.target.files?.[0] ?? null)} className={inputCls + ' py-2'} /></Field>
          <Field label="Describe the picture" hint="For people who cannot see it, and for Google."><input value={alt} onChange={(e) => setAlt(e.target.value)} maxLength={200} className={inputCls} placeholder="Bridal necklaces with teardrop stones" /></Field>
          <Field label="Where should it open?">
            <select value={link} onChange={(e) => setLink(e.target.value)} className={inputCls}>
              {links.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
              <option value="__custom">Another link…</option>
            </select>
          </Field>
          {link === '__custom' && <Field label="Link" hint="Starts with / for a page on your shop, for example /collections/necklace"><input value={custom} onChange={(e) => setCustom(e.target.value)} className={inputCls} /></Field>}
          <button type="submit" disabled={busy} className={btnPrimary}>{busy ? 'Uploading…' : 'Add banner'}</button>
        </form>
      </Card>

      {rows.map((b, i) => (
        <Card key={b.id}>
          <div className="flex flex-col gap-3 sm:flex-row">
            <img src={b.desktop_url} alt={b.alt} className="h-28 w-full rounded-lg object-cover sm:w-56" loading="lazy" />
            <div className="min-w-0 flex-1 space-y-2">
              <p className="text-[15px] font-medium">{i + 1}. {b.alt || 'Banner'}{!b.active && <span className="ml-2 rounded bg-cream-300 px-2 py-0.5 text-xs">Hidden</span>}</p>
              <select value={links.some((l) => l.value === b.link_url) ? b.link_url : '__keep'} onChange={(e) => e.target.value !== '__keep' && void patch(b.id, { link_url: e.target.value })} className={inputCls} aria-label="Where this banner opens">
                {!links.some((l) => l.value === b.link_url) && <option value="__keep">{b.link_url}</option>}
                {links.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
              </select>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={btnGhost} onClick={() => void move(i, -1)} disabled={i === 0} aria-label="Move earlier"><ArrowUp className="h-4 w-4" /></button>
                <button type="button" className={btnGhost} onClick={() => void move(i, 1)} disabled={i === rows.length - 1} aria-label="Move later"><ArrowDown className="h-4 w-4" /></button>
                <button type="button" className={btnGhost} onClick={() => void patch(b.id, { active: !b.active })}>{b.active ? <><EyeOff className="h-4 w-4" />Hide</> : <><Eye className="h-4 w-4" />Show</>}</button>
                <button type="button" className={btnDanger} onClick={() => void remove(b.id)}><Trash2 className="h-4 w-4" />Remove</button>
              </div>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}
