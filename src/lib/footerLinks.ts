import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { safeLink } from '@/lib/banners';

export interface FooterLink { id: string; group_name: string; label: string; link_url: string; sort_order: number; active: boolean }
export interface FooterGroup { name: string; links: FooterLink[] }

/** Groups keep the order in which their first link was added; links keep their own order inside a group. */
export function groupLinks(rows: FooterLink[]): FooterGroup[] {
  const sorted = [...rows].sort((a, b) => a.sort_order - b.sort_order);
  const out: FooterGroup[] = [];
  for (const r of sorted) {
    let g = out.find((x) => x.name === r.group_name);
    if (!g) { g = { name: r.group_name, links: [] }; out.push(g); }
    g.links.push({ ...r, link_url: safeLink(r.link_url) });
  }
  return out;
}

export function useFooterLinks(): FooterGroup[] {
  const [groups, setGroups] = useState<FooterGroup[]>([]);
  useEffect(() => {
    let live = true;
    void supabase.from('footer_links').select('*').eq('active', true).order('sort_order').then(({ data, error }) => {
      if (live && !error && data) setGroups(groupLinks(data as FooterLink[]));
    });
    return () => { live = false; };
  }, []);
  return groups;
}
