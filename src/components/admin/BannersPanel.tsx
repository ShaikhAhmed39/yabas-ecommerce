import { useCallback, useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Eye, EyeOff, ImagePlus, Trash2, Video } from 'lucide-react';
import { JewelLoader } from '@/components/JewelLoader';
import { supabase } from '@/lib/supabase';
import { errorMessage } from '@/lib/api';
import { collectionHref, productHref } from '@/lib/router';
import { uploadBannerImage, uploadBannerVideo } from '@/utils/bannerUpload';
import { Card, Field, Notice, btnDanger, btnGhost, btnPrimary, inputCls } from '@/components/admin/AdminUI';
import type { Banner } from '@/lib/banners';
import { useStoreConfig } from '@/lib/storeConfig';

const TARGET_BYTES = 350 * 1024;

/** Same idea as product photos: shrink and re-encode as WebP until it is about 350 KB, keeping the picture's own shape. */
async function toWebp(file: File, maxW = 1920): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  let width = Math.min(bmp.width, maxW);
  let best: Blob | null = null;
  for (let round = 0; round < 4; round++) {
    const c = document.createElement('canvas');
    c.width = Math.round(width); c.height = Math.round((bmp.height * width) / bmp.width);
    c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
    for (let q = 0.88; q >= 0.5; q -= 0.06) {
      const blob: Blob | null = await new Promise((res) => c.toBlob(res, 'image/webp', q));
      if (!blob) throw new Error('Could not read that picture.');
      best = blob;
      if (blob.size <= TARGET_BYTES) return blob;
    }
    width *= 0.85; // still too heavy at the lowest quality: make it a little smaller and try again
  }
  return best as Blob;
}

async function uploadBanner(file: File): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('Use a JPG, PNG or WebP picture.');
  if (file.size > 25 * 1024 * 1024) throw new Error('That picture is larger than 25 MB.');
  const blob = await toWebp(file);
  return uploadBannerImage(new File([blob], 'banner.webp', { type: 'image/webp' }));
}

interface LinkChoice { label: string; value: string }

export function BannersPanel() {
  const { config, refresh } = useStoreConfig();
  const style = config.hero_style === 'classic' ? 'classic' : 'banners';
  const setStyle = async (v: 'banners' | 'classic') => {
    setErr(null); setOkMsg(null);
    const { error } = await supabase.rpc('admin_set_store_config', { p_values: { hero_style: v } });
    if (error) return setErr(/unknown setting/.test(error.message) ? 'This choice is not switched on yet. Contact your developer to switch it on.' : errorMessage(error));
    await refresh(); setOkMsg('Saved. Your home page now uses this look.');
  };
  const [rows, setRows] = useState<Banner[] | null>(null);
  const [links, setLinks] = useState<LinkChoice[]>([{ label: 'Shop: all jewellery', value: '/shop' }]);
  const [err, setErr] = useState<string | null>(null);
  const [okMsg, setOkMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [kind, setKind] = useState<'picture' | 'video'>('picture');
  const [clip, setClip] = useState<File | null>(null);
  const [desktop, setDesktop] = useState<File | null>(null);
  const [mobile, setMobile] = useState<File | null>(null);
  const [alt, setAlt] = useState('');
  const [link, setLink] = useState('/shop');
  const [custom, setCustom] = useState('');

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('hero_banners').select('*').order('sort_order').order('created_at');
    if (error) { setErr(/hero_banners/.test(error.message) ? 'The banners feature is not switched on yet. Contact your developer to switch it on.' : errorMessage(error)); setRows([]); return; }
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
    if (kind === 'video') {
      if (!clip) return setErr('Choose the video first.');
      if (!['video/mp4', 'video/webm'].includes(clip.type)) return setErr('Use an MP4 or WebM video.');
      if (clip.size > 20 * 1024 * 1024) return setErr('Keep the video under 20 MB. A short clip of 5 to 10 seconds is best. Cloudinary shrinks it further for visitors.');
    }
    if (!desktop) return setErr(kind === 'video' ? 'Choose the cover picture. It shows while the video loads.' : 'Choose the computer (wide) picture first.');
    const target = link === '__custom' ? custom.trim() : link;
    if (!/^\/(?!\/)|^https:\/\//.test(target)) return setErr('The link must start with / (a page on your shop) or https://');
    if (alt.trim().length < 5) return setErr('Describe the picture in a few words, for example: Bridal necklaces with teardrop stones.');
    setBusy(true);
    try {
      const d = await uploadBanner(desktop);
      const m = mobile ? await uploadBanner(mobile) : null;
      const v = kind === 'video' && clip ? await uploadBannerVideo(clip) : null;
      const order = (rows ?? []).reduce((a, r) => Math.max(a, r.sort_order), 0) + 1;
      const { error } = await supabase.from('hero_banners').insert({ desktop_url: d, mobile_url: m, ...(v ? { video_url: v } : {}), alt: alt.trim(), link_url: target, sort_order: order, active: true });
      if (error) throw error;
      setDesktop(null); setMobile(null); setClip(null); setAlt(''); setOkMsg('Banner added. Open your home page to see it.');
      document.querySelectorAll<HTMLInputElement>('input[data-banner-file]').forEach((i) => { i.value = ''; });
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
      <Card title="Home banners">
        <p className="text-sm leading-6 text-ink/75">These are the big pictures and videos at the top of your home page. Tap one on the site and it opens the page you chose here. Changes show on the site straight away. There is no save or publish step.</p>
        <p className="mt-2 text-sm leading-6 text-ink/75">Make each picture in Canva or Gemini with the words and a Shop now button on it. Sizes: computer 1920 × 800 px, phone 1080 × 1350 px. With no banners here, the site shows its original hero.</p>
      </Card>

      <Card title="Which look do you want?">
        <div className="grid gap-2 sm:grid-cols-2" role="group" aria-label="Home page look">
          <button type="button" onClick={() => void setStyle('banners')} aria-pressed={style === 'banners'} className={`rounded-lg border p-3 text-left text-sm ${style === 'banners' ? 'border-onyx-300 bg-cream-200' : 'border-cream-400 bg-white'}`}><b className="block">Clickable banners</b><span className="text-ink/70">Full-width pictures or videos. Tap one and it opens a page.</span></button>
          <button type="button" onClick={() => void setStyle('classic')} aria-pressed={style === 'classic'} className={`rounded-lg border p-3 text-left text-sm ${style === 'classic' ? 'border-onyx-300 bg-cream-200' : 'border-cream-400 bg-white'}`}><b className="block">Classic hero</b><span className="text-ink/70">Your words on the left and the pictures (or first video) in an arch on the right.</span></button>
        </div>
        <p className="mt-2 text-sm text-ink/70">Both looks use the list below, so you never upload twice.</p>
      </Card>

      <Card title="Add to the home page">
        <div className="mb-3 grid grid-cols-2 gap-2" role="group" aria-label="What do you want to add?">
          <button type="button" onClick={() => setKind('picture')} aria-pressed={kind === 'picture'} className={kind === 'picture' ? btnPrimary : btnGhost}><ImagePlus className="h-4 w-4" />Add picture</button>
          <button type="button" onClick={() => setKind('video')} aria-pressed={kind === 'video'} className={kind === 'video' ? btnPrimary : btnGhost}><Video className="h-4 w-4" />Add video</button>
        </div>
        <form onSubmit={add} className="space-y-3">
          {kind === 'video' && <Field label="Video" hint="MP4 or WebM, 5 to 10 seconds, under 20 MB. It plays silently on a loop."><input data-banner-file type="file" accept="video/mp4,video/webm" onChange={(e) => setClip(e.target.files?.[0] ?? null)} className={inputCls + ' py-2'} /></Field>}
          <Field label={kind === 'video' ? 'Cover picture (wide)' : 'Computer picture (wide)'} hint={kind === 'video' ? 'Shown while the video loads, and to people who turn animations off.' : undefined}><input data-banner-file type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setDesktop(e.target.files?.[0] ?? null)} className={inputCls + ' py-2'} /></Field>
          <Field label="Phone picture (tall)" hint="Optional. Without it phones show the wide picture."><input data-banner-file type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setMobile(e.target.files?.[0] ?? null)} className={inputCls + ' py-2'} /></Field>
          <Field label="Describe it" hint="For people who cannot see it, and for Google."><input value={alt} onChange={(e) => setAlt(e.target.value)} maxLength={200} className={inputCls} placeholder="Bridal necklaces with teardrop stones" /></Field>
          <Field label="Where should it open?">
            <select value={link} onChange={(e) => setLink(e.target.value)} className={inputCls}>
              {links.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
              <option value="__custom">Another link…</option>
            </select>
          </Field>
          {link === '__custom' && <Field label="Link" hint="Starts with / for a page on your shop, for example /collections/necklace"><input value={custom} onChange={(e) => setCustom(e.target.value)} className={inputCls} /></Field>}
          <button type="submit" disabled={busy} className={btnPrimary}>{busy ? 'Uploading… please wait' : kind === 'video' ? 'Add video to home page' : 'Add picture to home page'}</button>
        </form>
      </Card>

      {rows.map((b, i) => (
        <Card key={b.id}>
          <div className="flex flex-col gap-3 sm:flex-row">
            <img src={b.desktop_url} alt={b.alt} className="h-28 w-full rounded-lg object-cover sm:w-56" loading="lazy" />
            <div className="min-w-0 flex-1 space-y-2">
              <p className="text-[15px] font-medium">{i + 1}. {b.alt || 'Banner'}{b.video_url && <span className="ml-2 rounded bg-cream-300 px-2 py-0.5 text-xs">Video</span>}{!b.active && <span className="ml-2 rounded bg-cream-300 px-2 py-0.5 text-xs">Hidden</span>}</p>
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
