import { useCallback, useEffect, useState } from 'react';
import { JewelLoader } from '@/components/JewelLoader';
import { supabase } from '@/lib/supabase';
import { errorMessage } from '@/lib/api';
import { Stars } from '@/components/ProductReviews';
import { btnDanger, btnGhost, btnPrimary, Card, Notice } from '@/components/admin/AdminUI';

interface Row { id: string; rating: number; body: string; photo_urls: string[]; display_name: string; status: 'pending' | 'approved' | 'rejected'; created_at: string; products: { title: string } | null }

export function ReviewsPanel() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [filter, setFilter] = useState<'pending' | 'approved' | 'rejected'>('pending');
  const [msg, setMsg] = useState<{ k: 'ok' | 'error'; t: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('product_reviews').select('id, rating, body, photo_urls, display_name, status, created_at, products(title)').order('created_at', { ascending: false }).limit(200);
    if (error) { setMsg({ k: 'error', t: errorMessage(error, 'Reviews are not switched on yet.') }); setRows([]); return; }
    setRows((data ?? []) as unknown as Row[]);
  }, []);
  useEffect(() => { void load(); }, [load]);

  const act = async (id: string, status: 'approved' | 'rejected' | 'pending') => {
    setBusy(id); setMsg(null);
    const { error } = await supabase.rpc('admin_moderate_review', { p_id: id, p_status: status });
    setBusy(null);
    if (error) { setMsg({ k: 'error', t: errorMessage(error) }); return; }
    setMsg({ k: 'ok', t: status === 'approved' ? 'Approved. It shows on the product page after the next site update (within the hour).' : status === 'rejected' ? 'Rejected. It will not be shown.' : 'Moved back to waiting.' });
    void load();
  };

  if (!rows) return <div className="grid place-items-center py-16"><JewelLoader size={40} className="text-gold-600" label="Loading reviews" /></div>;
  const shown = rows.filter((r) => r.status === filter);
  const count = (s: Row['status']) => rows.filter((r) => r.status === s).length;

  return (
    <div className="space-y-4">
      {msg && <Notice kind={msg.k}>{msg.t}</Notice>}
      <Card title="Customer reviews">
        <p className="text-sm text-ink/70">Only customers whose order was delivered can write a review. Read each one, look at the photos, then approve or reject. Nothing shows on the website until you approve it, and stars appear only from approved reviews.</p>
        <div className="mt-4 flex flex-wrap gap-2" role="tablist">
          {(['pending', 'approved', 'rejected'] as const).map((s) => (
            <button key={s} role="tab" aria-selected={filter === s} onClick={() => setFilter(s)} className={`${btnGhost} ${filter === s ? '!bg-onyx-300 !text-white' : ''}`}>
              {s === 'pending' ? 'Waiting' : s === 'approved' ? 'Approved' : 'Rejected'} ({count(s)})
            </button>
          ))}
        </div>
      </Card>
      {shown.length === 0 && <p className="px-1 text-sm text-ink/60">Nothing here.</p>}
      {shown.map((r) => (
        <Card key={r.id}>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1"><Stars value={r.rating} /><b className="text-sm">{r.display_name}</b><span className="text-xs text-ink/55">{new Date(r.created_at).toLocaleDateString('en-IN')}</span></div>
          <p className="mt-1 text-sm text-ink/70">on <b>{r.products?.title ?? 'a piece'}</b></p>
          <p className="mt-2 whitespace-pre-line text-[15px] leading-7">{r.body}</p>
          {r.photo_urls.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{r.photo_urls.map((u) => <a key={u} href={u} target="_blank" rel="noopener noreferrer"><img src={u} alt="" className="h-24 w-24 rounded object-cover" loading="lazy" /></a>)}</div>}
          <div className="mt-4 flex flex-wrap gap-2">
            {r.status !== 'approved' && <button disabled={busy === r.id} onClick={() => void act(r.id, 'approved')} className={btnPrimary}>Approve</button>}
            {r.status !== 'rejected' && <button disabled={busy === r.id} onClick={() => void act(r.id, 'rejected')} className={btnDanger}>Reject</button>}
            {r.status !== 'pending' && <button disabled={busy === r.id} onClick={() => void act(r.id, 'pending')} className={btnGhost}>Move back to waiting</button>}
          </div>
        </Card>
      ))}
    </div>
  );
}
