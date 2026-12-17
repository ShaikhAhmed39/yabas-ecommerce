import { useEffect, useState } from 'react';
import { JewelLoader } from '@/components/JewelLoader';
import { supabase } from '@/lib/supabase';
import { errorMessage } from '@/lib/api';
import { collectionHref } from '@/lib/router';
import { money } from '@/lib/orders';
import { Card, Field, Notice, Toggle, btnPrimary, inputCls } from '@/components/admin/AdminUI';
import type { SitePopup } from '@/components/OfferPopups';

interface CouponRow { code: string; kind: 'percent' | 'flat'; value: number; min_order: number; max_discount: number | null; expires_at: string | null }
const BLANK = (kind: 'coupon' | 'gift'): SitePopup => ({
  kind, active: false, delay_seconds: kind === 'coupon' ? 2 : 6, frequency: kind === 'coupon' ? 'once' : 'daily', eyebrow: kind === 'coupon' ? 'WELCOME OFFER' : 'FREE GIFT WITH YOUR ORDER',
  heading: '', message: '', small_print: '', coupon_code: null, button_text: kind === 'coupon' ? 'SHOP NOW' : 'KEEP SHOPPING', button_link: '/shop',
  spend_over: kind === 'gift' ? 2999 : null, gift_name: '', ends_on: null,
});
const FREQ = [['once', 'Once per visitor'], ['daily', 'Once a day'], ['always', 'Every visit']] as const;
const pad = (d: string) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' });

export function PopupsPanel() {
  const [coupon, setCoupon] = useState<SitePopup | null>(null);
  const [gift, setGift] = useState<SitePopup | null>(null);
  const [coupons, setCoupons] = useState<CouponRow[]>([]);
  const [links, setLinks] = useState<{ label: string; value: string }[]>([{ label: 'Shop: all jewellery', value: '/shop' }]);
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      const { data, error } = await supabase.from('site_popups').select('*');
      if (error) { setErr(/site_popups/.test(error.message) ? 'Popups are not switched on yet. Contact your developer to switch them on.' : errorMessage(error)); setCoupon(BLANK('coupon')); setGift(BLANK('gift')); return; }
      const rows = (data ?? []) as SitePopup[];
      setCoupon(rows.find((r) => r.kind === 'coupon') ?? BLANK('coupon'));
      setGift(rows.find((r) => r.kind === 'gift') ?? BLANK('gift'));
    })();
    void (async () => {
      const { data } = await supabase.from('coupons').select('code,kind,value,min_order,max_discount,expires_at').eq('is_active', true).eq('source', 'manual').order('code');
      setCoupons((data ?? []) as CouponRow[]);
      const { data: prods } = await supabase.from('products').select('category');
      const cats = [...new Set((prods ?? []).map((p: { category: string | null }) => p.category).filter(Boolean))] as string[];
      setLinks([{ label: 'Shop: all jewellery', value: '/shop' }, ...cats.map((c) => ({ label: `Collection: ${c}`, value: collectionHref(c) }))]);
    })();
  }, []);

  const save = async (p: SitePopup) => {
    setErr(null); setOk(null);
    if (p.active && !p.heading.trim()) return setErr('Write the big heading before you switch this popup on.');
    if (p.kind === 'gift' && p.active && (!p.spend_over || p.spend_over < 1)) return setErr('Enter the amount a customer must spend.');
    if (p.kind === 'gift' && p.active && !p.gift_name.trim()) return setErr('Write what the gift is, so you remember what to pack.');
    setBusy(p.kind);
    const { error } = await supabase.from('site_popups').upsert({ ...p, coupon_code: p.kind === 'coupon' ? p.coupon_code || null : null, ends_on: p.ends_on || null, updated_at: new Date().toISOString() }, { onConflict: 'kind' });
    setBusy(null);
    if (error) setErr(errorMessage(error)); else setOk(`Saved. ${p.active ? 'It is live on your site now.' : 'It is switched off, so visitors will not see it.'}`);
  };

  if (!coupon || !gift) return <div className="grid place-items-center py-16"><JewelLoader size={40} className="text-gold-600" label="Loading popups" /></div>;

  const pickCoupon = (code: string) => {
    const c = coupons.find((x) => x.code === code);
    if (!c) return setCoupon({ ...coupon, coupon_code: null });
    const off = c.kind === 'percent' ? `${c.value}% off` : `${money(c.value)} off`;
    setCoupon({
      ...coupon, coupon_code: c.code,
      heading: coupon.heading || off,
      message: `Use this code at checkout${c.min_order > 0 ? ` on orders above ${money(c.min_order)}` : ''}.${c.expires_at ? ` Valid till ${pad(c.expires_at)}.` : ''}`,
      small_print: [c.max_discount ? `Maximum discount ${money(c.max_discount)}.` : '', 'One use per customer.'].filter(Boolean).join(' '),
    });
  };
  const num = (v: string) => (v === '' ? 0 : Number(v.replace(/\D/g, '')));

  return (
    <div className="space-y-4">
      {err && <Notice kind="error">{err}</Notice>}
      {ok && <Notice kind="ok">{ok}</Notice>}
      <Card title="Popups">
        <p className="text-sm leading-6 text-ink/75">Offers that appear on your site. Switch each one on or off and change the words and numbers any time. Press Save and it is live straight away. Popups never appear on the checkout page, and a customer can always close them.</p>
      </Card>

      <Card title="Popup 1: Coupon offer">
        <div className="space-y-3">
          <Toggle checked={coupon.active} onChange={(v) => setCoupon({ ...coupon, active: v })} label={coupon.active ? 'On' : 'Off'} />
          <Field label="Coupon to show" hint="Pick from the coupons you made in Coupons. The words below fill in by themselves, and you can change them.">
            <select className={inputCls} value={coupon.coupon_code ?? ''} onChange={(e) => pickCoupon(e.target.value)}>
              <option value="">No coupon, just a message</option>
              {coupons.map((c) => <option key={c.code} value={c.code}>{c.code} ({c.kind === 'percent' ? `${c.value}% off` : `${money(c.value)} off`}{c.min_order > 0 ? `, min ${money(c.min_order)}` : ''})</option>)}
            </select>
          </Field>
          <Field label="Show after (seconds)"><input className={inputCls} inputMode="numeric" value={coupon.delay_seconds} onChange={(e) => setCoupon({ ...coupon, delay_seconds: Math.min(120, num(e.target.value)) })} /></Field>
          <Field label="Small line on top"><input className={inputCls} maxLength={40} value={coupon.eyebrow} onChange={(e) => setCoupon({ ...coupon, eyebrow: e.target.value })} /></Field>
          <Field label="Big heading" hint="Example: 10% off all necklaces"><input className={inputCls} maxLength={80} value={coupon.heading} onChange={(e) => setCoupon({ ...coupon, heading: e.target.value })} /></Field>
          <Field label="Message"><textarea className={`${inputCls} h-auto py-2`} rows={3} maxLength={300} value={coupon.message} onChange={(e) => setCoupon({ ...coupon, message: e.target.value })} /></Field>
          <Field label="Small print (optional)"><input className={inputCls} maxLength={200} value={coupon.small_print} onChange={(e) => setCoupon({ ...coupon, small_print: e.target.value })} /></Field>
          <Field label="Button says"><input className={inputCls} maxLength={30} value={coupon.button_text} onChange={(e) => setCoupon({ ...coupon, button_text: e.target.value })} /></Field>
          <Field label="Button opens">
            <select className={inputCls} value={coupon.button_link} onChange={(e) => setCoupon({ ...coupon, button_link: e.target.value })}>
              {links.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
            </select>
          </Field>
          <Field label="How often to show it">
            <select className={inputCls} value={coupon.frequency} onChange={(e) => setCoupon({ ...coupon, frequency: e.target.value as SitePopup['frequency'] })}>
              {FREQ.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
            </select>
          </Field>
          <button className={btnPrimary} disabled={busy === 'coupon'} onClick={() => void save(coupon)}>{busy === 'coupon' ? 'Saving…' : 'Save popup 1'}</button>
        </div>
      </Card>

      <Card title="Popup 2: Free gift">
        <div className="space-y-3">
          <Toggle checked={gift.active} onChange={(v) => setGift({ ...gift, active: v })} label={gift.active ? 'On' : 'Off'} />
          <Field label="Customer must spend at least (₹)"><input className={inputCls} inputMode="numeric" value={gift.spend_over ?? ''} onChange={(e) => setGift({ ...gift, spend_over: num(e.target.value) || null })} /></Field>
          <Field label="Your gift" hint="Only for you and the popup, for example: a pair of studs"><input className={inputCls} maxLength={80} value={gift.gift_name} onChange={(e) => setGift({ ...gift, gift_name: e.target.value })} /></Field>
          <Field label="Offer ends on (optional)" hint="After this day the popup stops by itself."><input type="date" className={inputCls} value={gift.ends_on ?? ''} onChange={(e) => setGift({ ...gift, ends_on: e.target.value || null })} /></Field>
          <Field label="Big heading" hint={`Example: Spend ${money(gift.spend_over ?? 2999)} and get a free gift`}><input className={inputCls} maxLength={80} value={gift.heading} onChange={(e) => setGift({ ...gift, heading: e.target.value })} /></Field>
          <Field label="Message"><textarea className={`${inputCls} h-auto py-2`} rows={3} maxLength={300} value={gift.message} onChange={(e) => setGift({ ...gift, message: e.target.value })} /></Field>
          <Field label="Show after (seconds)"><input className={inputCls} inputMode="numeric" value={gift.delay_seconds} onChange={(e) => setGift({ ...gift, delay_seconds: Math.min(120, num(e.target.value)) })} /></Field>
          <Field label="How often to show it">
            <select className={inputCls} value={gift.frequency} onChange={(e) => setGift({ ...gift, frequency: e.target.value as SitePopup['frequency'] })}>
              {FREQ.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
            </select>
          </Field>
          <Notice kind="info">The gift is real, so every paid order at or above this amount shows <b>Pack a gift</b> in Orders. You pack it by hand. Switch this on only when you have the gift in stock.</Notice>
          <button className={btnPrimary} disabled={busy === 'gift'} onClick={() => void save(gift)}>{busy === 'gift' ? 'Saving…' : 'Save popup 2'}</button>
        </div>
      </Card>
    </div>
  );
}
