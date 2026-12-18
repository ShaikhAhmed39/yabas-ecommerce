import { bump } from '@/lib/fx';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { resolveWishlist } from '@/utils/wishlistMerge';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';

interface Ctx {
  ids: Set<string>;
  has: (id: string) => boolean;
  toggle: (id: string) => void;
}
const WishlistContext = createContext<Ctx | undefined>(undefined);
const KEY = 'yabas-wishlist-v1';
const OWNER_KEY = 'yabas-wishlist-owner-v1'; // 'guest' or the account id this browser's list belongs to

function load(): string[] {
  try {
    const p: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(p) ? p.filter((x): x is string => typeof x === 'string') : [];
  } catch { return []; }
}

function storedOwner(): string {
  try { return localStorage.getItem(OWNER_KEY) || 'guest'; } catch { return 'guest'; }
}
function setOwner(o: string) {
  try { localStorage.setItem(OWNER_KEY, o); } catch { /* ignore */ }
}

/** Saved pieces live in this browser, and are also synced to the account (or guest session) so they follow the customer. */
export function WishlistProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const [ids, setIds] = useState<Set<string>>(() => new Set(load()));
  const syncedFor = useRef<string | null>(null);

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify([...ids])); } catch { /* ignore */ }
  }, [ids]);

  const userId = user?.id ?? null;
  const owner = user ? (user.is_anonymous ? 'guest' : user.id) : null;

  // Signed out (or the session ended): the list on this device belonged to the account, so it must not stay visible
  // and must never be copied into the next person's account. The account keeps its own copy online.
  useEffect(() => {
    if (owner || authLoading) return; // wait until the saved session has been looked up
    syncedFor.current = null;
    if (storedOwner() !== 'guest') {
      setIds(new Set());
      try { localStorage.removeItem(KEY); } catch { /* ignore */ }
      setOwner('guest');
    }
  }, [owner, authLoading]);

  useEffect(() => {
    if (!userId || !owner || syncedFor.current === userId) return;
    syncedFor.current = userId;
    void (async () => {
      const { data } = await supabase.from('wishlist_items').select('product_id');
      const server = (data ?? []).map((r: { product_id: string }) => r.product_id);
      const { ids: merged, toUpload } = resolveWishlist(storedOwner(), owner, server, load());
      if (toUpload.length) {
        await supabase.from('wishlist_items').upsert(toUpload.map((product_id) => ({ user_id: userId, product_id })), { onConflict: 'user_id,product_id', ignoreDuplicates: true });
      }
      setOwner(owner);
      setIds(new Set(merged));
    })().catch(() => { syncedFor.current = null; /* wishlist stays local */ });
  }, [userId, owner]);

  const idsRef = useRef(ids);
  idsRef.current = ids;
  const toggle = useCallback((id: string) => {
    if (!idsRef.current.has(id)) window.setTimeout(() => bump('wish'), 0); // saving: the heart wobbles
    setIds((prev) => {
      const next = new Set(prev);
      const adding = !next.has(id);
      if (adding) next.add(id); else next.delete(id);
      if (userId) {
        const op = adding
          ? supabase.from('wishlist_items').upsert({ user_id: userId, product_id: id }, { onConflict: 'user_id,product_id', ignoreDuplicates: true })
          : supabase.from('wishlist_items').delete().eq('user_id', userId).eq('product_id', id);
        void Promise.resolve(op).catch(() => { /* local copy still saved */ });
      }
      return next;
    });
  }, [userId]);

  const value = useMemo(() => ({ ids, has: (id: string) => ids.has(id), toggle }), [ids, toggle]);
  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlist must be used within WishlistProvider');
  return ctx;
}
