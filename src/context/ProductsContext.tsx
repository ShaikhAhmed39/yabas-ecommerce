import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { supabase } from '@/lib/supabase';
import type { Product } from '@/types';
import { imgVariant, productImages } from '@/utils/images';
import { prefetchPhotos, readCache, saveCache } from '@/lib/offline';

interface ProductsContextValue {
  products: Product[];
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  /** Re-reads the live shop (stock and prices) if the last live read is older than a minute. Call before paying. */
  ensureFresh: () => Promise<void>;
}

const ProductsContext = createContext<ProductsContextValue | undefined>(undefined);

/**
 * The catalogue normally comes from /catalog.json, a plain file built with the site and cached by Cloudflare, so a
 * visitor costs the database nothing. The live database is read only when it matters (cart, checkout, "try again")
 * or when the file is missing. The server always re-checks price and stock when an order is created.
 */
async function loadStaticCatalog(): Promise<Product[] | null> {
  try {
    const res = await fetch('/catalog.json', { cache: 'default' });
    if (!res.ok) return null;
    const data: unknown = await res.json();
    return Array.isArray(data) && data.length > 0 ? (data as Product[]) : null;
  } catch {
    return null;
  }
}

/** Loads the catalogue ONCE for the whole app (grid, gallery and cart all share it) and refreshes when the tab regains focus. */
export function ProductsProvider({ children }: { children: ReactNode }) {
  // the last catalogue seen on this phone, so the shop still shows every product with no internet
  const cached = useRef(readCache<Product[]>('products'));
  const [products, setProducts] = useState<Product[]>(cached.current ?? []);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const lastLoad = useRef(0);

  const applyList = useCallback((list: Product[]) => {
    setProducts(list);
    saveCache('products', list);
    prefetchPhotos(list.flatMap((p) => productImages(p).flatMap((u) => [imgVariant(u, 'sm'), imgVariant(u, 'md')])));
    cached.current = list;
    setError(null);
  }, []);

  const loadFast = useCallback(async () => {
    const list = await loadStaticCatalog();
    if (list) { applyList(list); setLoading(false); return true; }
    return false;
  }, [applyList]);

  const refetch = useCallback(async () => {
    try {
      const { data, error: queryError } = await supabase
        .from('products')
        .select('*')
        .order('created_at', { ascending: false });
      if (queryError) throw queryError;
      applyList((data ?? []) as Product[]);
      lastLoad.current = Date.now();
    } catch {
      // with a saved catalogue we keep showing it quietly; the offline banner explains
      if (!cached.current?.length) setError('Could not load products. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [applyList]);

  const ensureFresh = useCallback(async () => {
    if (Date.now() - lastLoad.current > 60_000) await refetch();
  }, [refetch]);

  useEffect(() => {
    void loadFast().then((ok) => { if (!ok) void refetch(); });
    // Coming back to the tab or the internet: re-read the cached file (cheap), at most every 5 minutes.
    let lastFast = Date.now();
    const onVisible = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastFast > 300_000) { lastFast = Date.now(); void loadFast(); }
    };
    const onOnline = () => void loadFast();
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('online', onOnline);
    return () => { document.removeEventListener('visibilitychange', onVisible); window.removeEventListener('online', onOnline); };
  }, [refetch, loadFast]);

  return <ProductsContext.Provider value={{ products, loading, error, refetch, ensureFresh }}>{children}</ProductsContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useProducts() {
  const ctx = useContext(ProductsContext);
  if (!ctx) throw new Error('useProducts must be used within ProductsProvider');
  return ctx;
}
