import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Eye, EyeOff, Trash2 } from 'lucide-react';
import { JewelLoader } from '@/components/JewelLoader';
import { supabase } from '@/lib/supabase';
import { errorMessage } from '@/lib/api';
import { collectionHref, productHref, shopHref } from '@/lib/router';
import { Card, Field, Notice, btnDanger, btnGhost, btnPrimary, inputCls } from '@/components/admin/AdminUI';
import { groupLinks, type FooterLink } from '@/lib/footerLinks';

interface LinkChoice { label: string; value: string }
const NEW_GROUP = '__new';

export function FooterLinksPanel() {
  const [rows, setRows] = useState<FooterLink[] | null>(null);
  const [links, setLinks] = useState<LinkChoice[]>([{ label: 'Shop: all jewellery', value: '/shop' }]);
  const [group, setGroup] = useState('');
  const [newGroup, setNewGroup] = useState('');
  const [label, setLabel] = useState('');
  const [target, setTarget] = useState('/shop');
  const [words, setWords] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('footer_links').select('*').order('sort_order');
    if (error) { setErr(/footer_links/.test(error.message) ? 'Footer links are not switched on yet. Contact your developer to switch them on.' : errorMessage(error)); setRows([]); return; }
    setRows((data ?? []) as FooterLink[]);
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

  const groups = useMemo(() => groupLinks(rows ?? []), [rows]);
  const groupNames = groups.map((g) => g.name);
  const chosenGroup = (group === NEW_GROUP || (!group && groupNames.length === 0)) ? newGroup.trim() : (group || groupNames[0] || '');

  const add = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(null); setOk(null);
    if (!chosenGroup) return setErr('Choose a heading, or write a new one.');
    if (!label.trim()) return setErr('Write the words customers will see.');
    const url = target === '__words' ? (words.trim() ? shopHref('All', words.trim()) : '') : target;
    if (!url) return setErr('Write the words customers should search for.');
    setBusy(true);
    const order = (rows ?? []).reduce((m, r) => Math.max(m, r.sort_order), 0) + 10;
    const { error } = await supabase.from('footer_links').insert({ group_name: chosenGroup.slice(0, 40), label: label.trim().slice(0, 60), link_url: url, sort_order: order, active: true });
    setBusy(false);
    if (error) return setErr(errorMessage(error));
    setLabel(''); setWords(''); setOk('Added. It shows at the bottom of your site now.'); await load();
  };

  const patch = async (id: string, values: Partial<FooterLink>) => {
    setErr(null); setOk(null);
    const { error } = await supabase.from('footer_links').update(values).eq('id', id);
    if (error) return setErr(errorMessage(error));
    await load();
  };
  const remove = async (r: FooterLink) => {
    if (!window.confirm(`Remove "${r.label}" from the footer?`)) return;
    const { error } = await supabase.from('footer_links').delete().eq('id', r.id);
    if (error) return setErr(errorMessage(error));
    await load();
  };
  // swap places with the neighbour inside the same heading
  const move = async (g: { links: FooterLink[] }, i: number, d: -1 | 1) => {
    const a = g.links[i], b = g.links[i + d]; if (!a || !b) return;
    await Promise.all([patch(a.id, { sort_order: b.sort_order }), patch(b.id, { sort_order: a.sort_order })]);
  };
  const renameGroup = async (g: { name: string; links: FooterLink[] }) => {
    const n = window.prompt('New heading', g.name)?.trim();
    if (!n || n === g.name) return;
    const { error } = await supabase.from('footer_links').update({ group_name: n.slice(0, 40) }).eq('group_name', g.name);
    if (error) return setErr(errorMessage(error));
    await load();
  };

  if (!rows) return <div className="grid place-items-center py-16"><JewelLoader size={40} className="text-gold-600" label="Loading footer links" /></div>;

  return (
    <div className="space-y-4">
      {err && <Notice kind="error">{err}</Notice>}
      {ok && <Notice kind="ok">{ok}</Notice>}
      <Card title="Footer links (Popular searches)">
        <p className="text-sm leading-6 text-ink/75">Links shown in a block at the very bottom of every page, under headings you choose, for example “For women” or “Gifting”. For each link, write the words customers see and choose the page it opens. Only link to pages that really have your pieces on them.</p>
      </Card>

      <Card title="Add a link">
        <form onSubmit={add} className="space-y-3">
          <Field label="Heading">
            <select className={inputCls} value={group || (groupNames[0] ?? NEW_GROUP)} onChange={(e) => setGroup(e.target.value)}>
              {groupNames.map((n) => <option key={n} value={n}>{n}</option>)}
              <option value={NEW_GROUP}>A new heading…</option>
            </select>
          </Field>
          {(group === NEW_GROUP || groupNames.length === 0) && <Field label="New heading" hint="Example: For women, For gifting, Jewellery by festival"><input className={inputCls} maxLength={40} value={newGroup} onChange={(e) => setNewGroup(e.target.value)} /></Field>}
          <Field label="Words customers see" hint="Example: Bridal necklaces"><input className={inputCls} maxLength={60} value={label} onChange={(e) => setLabel(e.target.value)} /></Field>
          <Field label="Opens" hint="A collection or product page helps Google most. “Search for words” shows pieces matching those words.">
            <select className={inputCls} value={target} onChange={(e) => setTarget(e.target.value)}>
              {links.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
              <option value="__words">Search for words…</option>
            </select>
          </Field>
          {target === '__words' && <Field label="Words to search for" hint="Example: kundan"><input className={inputCls} value={words} onChange={(e) => setWords(e.target.value)} /></Field>}
          <button className={btnPrimary} disabled={busy}>{busy ? 'Adding…' : 'Add link'}</button>
        </form>
      </Card>

      {groups.length === 0 ? <Card><p className="text-sm text-ink/70">No links yet. Add your first one above.</p></Card> : groups.map((g) => (
        <Card key={g.name} title={g.name} action={<button className={btnGhost} onClick={() => void renameGroup(g)}>Rename heading</button>}>
          <ul className="divide-y divide-cream-400">
            {g.links.map((r, i) => (
              <li key={r.id} className="flex flex-wrap items-center gap-2 py-2">
                <div className="min-w-0 flex-1">
                  <p className={`truncate text-sm ${r.active ? 'text-ink' : 'text-ink/45 line-through'}`}>{r.label}</p>
                  <p className="truncate text-xs text-ink/50">{r.link_url}</p>
                </div>
                <button className={btnGhost} aria-label="Move up" disabled={i === 0} onClick={() => void move(g, i, -1)}><ArrowUp className="h-4 w-4" /></button>
                <button className={btnGhost} aria-label="Move down" disabled={i === g.links.length - 1} onClick={() => void move(g, i, 1)}><ArrowDown className="h-4 w-4" /></button>
                <button className={btnGhost} aria-label={r.active ? 'Hide' : 'Show'} onClick={() => void patch(r.id, { active: !r.active })}>{r.active ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}</button>
                <button className={btnDanger} aria-label="Remove" onClick={() => void remove(r)}><Trash2 className="h-4 w-4" /></button>
              </li>
            ))}
          </ul>
        </Card>
      ))}
    </div>
  );
}
