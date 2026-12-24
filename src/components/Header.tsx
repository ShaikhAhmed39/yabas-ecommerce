import { useEffect, useMemo, useRef, useState } from 'react';
import { SearchOverlay } from '@/components/SearchOverlay';
import { LookToggles } from '@/components/LookToggles';
import { imgVariant } from '@/utils/images';
import { Heart, Package, Search, ShoppingCart, User, Truck, LogOut, LayoutDashboard, LogIn } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { useWishlist } from '@/context/WishlistContext';
import { go, productHref, shopHref, type Route } from '@/lib/router';
import { useProducts } from '@/context/ProductsContext';
import { useTypedPlaceholder } from '@/lib/useTypedPlaceholder';

const LOGO_PATH = '/yabas_logo.png';
const NAV = [
  { label: 'Home', href: '/' , match: 'home' },
  { label: 'Shop all', href: '/shop', match: 'shop' },
  { label: 'Bridal', href: shopHref('Bridal'), match: '' },
  { label: 'Track order', href: '/track', match: 'track' },
] as const;

export function Header({ route, onSignIn }: { route: Route; onSignIn: () => void }) {
  const { totalItems, setCartOpen } = useCart();
  const { user, isGuest, isAdmin, signOut } = useAuth();
  const wish = useWishlist();
  const { products } = useProducts();
  const catNames = useMemo(() => [...new Set(products.map((p) => p.category).filter(Boolean))].slice(0, 8) as string[], [products]);
  const deskInput = useRef<HTMLInputElement>(null);
  const mobileLabel = useRef<HTMLSpanElement>(null);
  useTypedPlaceholder(deskInput, catNames, 'placeholder');
  useTypedPlaceholder(mobileLabel, catNames, 'text');
  const staticHint = `Search ${catNames[0] ?? 'jewellery'}…`;
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuMounted, setMenuMounted] = useState(false); // stays on screen a moment after closing so it can slide away
  const [menuTop, setMenuTop] = useState(64);
  const headerRef = useRef<HTMLElement>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [acctOpen, setAcctOpen] = useState(false);
  // Phones: the full search bar shrinks into a search icon once the page is scrolled a little (and comes back at the top)
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => setCompact((c) => (c ? window.scrollY > 24 : window.scrollY > 80)));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { window.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); };
  }, []);
  const [q, setQ] = useState('');
  const acctRef = useRef<HTMLDivElement>(null);
  const signedIn = Boolean(user) && !isGuest;

  useEffect(() => {
    if (!acctOpen) return;
    const close = (e: MouseEvent) => { if (!acctRef.current?.contains(e.target as Node)) setAcctOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [acctOpen]);

  useEffect(() => { setMenuOpen(false); setSearchOpen(false); setAcctOpen(false); }, [route]);

  // the menu opens under the header so the three lines can turn into the X right where the finger is
  useEffect(() => {
    if (menuOpen) {
      setMenuTop(Math.round(headerRef.current?.getBoundingClientRect().bottom ?? 64));
      setMenuMounted(true);
      const prev = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenuOpen(false); };
      window.addEventListener('keydown', esc);
      return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', esc); };
    }
    const t = window.setTimeout(() => setMenuMounted(false), 280);
    return () => window.clearTimeout(t);
  }, [menuOpen]);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    go(shopHref('All', q.trim()).slice(1));
    setSearchOpen(false);
  };

  const suggestions = q.trim().length >= 2
    ? products.filter((p) => p.title.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 5)
    : [];

  const iconBtn = 'relative grid h-11 w-11 place-items-center rounded-full text-ink transition-colors [@media(hover:hover)]:hover:bg-black/5 outline-none focus-visible:ring-2 focus-visible:ring-gold-600';
  const badge = 'absolute right-0.5 top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-onyx-300 px-1 text-[10px] font-semibold text-white';

  const searchBox = (
    <form onSubmit={submitSearch} role="search" className="relative w-full">
      <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/50" aria-hidden />
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        type="search"
        aria-label="Search jewellery"
        ref={deskInput}
        placeholder={staticHint}
        className="h-11 w-full rounded-full border border-cream-400 bg-white pl-11 pr-4 text-[15px] shadow-[inset_0_2px_3px_rgba(60,40,10,.10),0_8px_16px_-8px_rgba(60,40,10,.35)] transition-shadow lg:h-12 lg:pl-12 lg:text-base text-ink placeholder:text-ink/45 focus:border-gold-400 focus:shadow-[inset_0_2px_3px_rgba(60,40,10,.08),0_10px_20px_-8px_rgba(169,132,69,.55)] focus:outline-none"
      />
      {suggestions.length > 0 && (
        <ul className="absolute left-0 right-0 top-12 z-50 overflow-hidden rounded-md border border-gold-400/40 bg-cream-50 shadow-medium">
          {suggestions.map((p) => (
            <li key={p.id}>
              <a href={productHref(p)} onClick={() => setQ('')} className="flex items-center gap-3 px-3 py-2 text-sm text-ink hover:bg-cream-200">
                <img src={imgVariant(p.image_url, 'sm')} alt="" className="h-9 w-9 rounded object-cover" />
                <span className="line-clamp-1">{p.title}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </form>
  );

  return (
    <header ref={headerRef} className={`sticky top-0 ${menuMounted ? 'z-[60]' : 'z-40'}`}>
      <div className="border-b border-cream-400 bg-cream-100">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-2 sm:px-6 lg:h-[76px] lg:gap-8 lg:px-8">
          <button onClick={() => setMenuOpen((o) => !o)} className={`${iconBtn} z-[2] lg:hidden`} aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen}>
            <span className="relative block h-6 w-6" aria-hidden>
              <span className={`absolute left-[3px] top-[5px] h-[2px] w-[18px] rounded bg-ink transition-all duration-300 ${menuOpen ? '!bg-white translate-y-[7px] rotate-45' : ''}`} />
              <span className={`absolute left-[3px] top-[11px] h-[2px] w-[18px] rounded bg-ink transition-all duration-200 ${menuOpen ? 'scale-x-0 bg-white opacity-0' : ''}`} />
              <span className={`absolute left-[3px] top-[17px] h-[2px] w-[18px] rounded bg-ink transition-all duration-300 ${menuOpen ? '!bg-white -translate-y-[7px] -rotate-45' : ''}`} />
            </span>
          </button>

          <a href="/" className="flex flex-1 items-center justify-center gap-3 lg:flex-none lg:justify-start" aria-label="Yaba's Imitation & Jewellery, home">
            <img src={LOGO_PATH} alt="" className="hidden h-11 w-11 rounded-full object-cover ring-1 ring-cream-400 sm:block" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
            <span className="text-center leading-none lg:text-left">
              <span className="block font-display text-[28px] font-medium tracking-[0.14em] text-ink lg:text-[30px]">YABA&apos;S</span>
              <span className="mt-1 block font-sans text-[8.5px] tracking-[0.34em] text-gold-600 sm:text-[9.5px]">IMITATION &amp; JEWELLERY</span>
            </span>
          </a>

          <div className="hidden flex-1 lg:block"><div className="mx-auto max-w-2xl">{searchBox}</div></div>

          <div className="flex items-center">
            <button type="button" onClick={() => setSearchOpen(true)} aria-label="Search jewellery" tabIndex={compact ? 0 : -1} aria-hidden={!compact}
              className={`${iconBtn} lg:hidden transition-all duration-200 ${compact ? 'opacity-100' : 'pointer-events-none !w-0 overflow-hidden opacity-0'}`}>
              <Search className="h-[22px] w-[22px]" />
            </button>
            <a href="/wishlist" data-fx="wish" className={`${iconBtn} hidden sm:grid`} aria-label={`Wishlist, ${wish.ids.size} saved`}>
              <Heart className="h-[22px] w-[22px]" />
              {wish.ids.size > 0 && <span className={badge}>{wish.ids.size}</span>}
            </a>
            <LookToggles />
            <div ref={acctRef} className="relative hidden lg:block">
              <button onClick={() => setAcctOpen((v) => !v)} className={iconBtn} aria-label="Account" aria-expanded={acctOpen}><User className="h-[22px] w-[22px]" /></button>
              {acctOpen && (
                <div className="absolute right-0 top-12 w-56 overflow-hidden rounded-md border border-gold-400/50 bg-cream-50 py-1 text-sm text-ink shadow-medium">
                  {signedIn && <p className="truncate border-b border-gold-400/30 px-4 py-2 text-xs text-ink/60">{user?.email}</p>}
                  <a href="/orders" className="flex items-center gap-3 px-4 py-2.5 hover:bg-cream-200"><Package className="h-4 w-4" />My orders</a>
                  <a href="/track" className="flex items-center gap-3 px-4 py-2.5 hover:bg-cream-200"><Truck className="h-4 w-4" />Track an order</a>
                  <a href="/wishlist" className="flex items-center gap-3 px-4 py-2.5 hover:bg-cream-200"><Heart className="h-4 w-4" />Wishlist</a>
                  {isAdmin && <a href="/admin" className="flex items-center gap-3 px-4 py-2.5 hover:bg-cream-200"><LayoutDashboard className="h-4 w-4" />Admin panel</a>}
                  {signedIn
                    ? <button onClick={() => void signOut()} className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-cream-200"><LogOut className="h-4 w-4" />Sign out</button>
                    : <button onClick={onSignIn} className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-cream-200"><LogIn className="h-4 w-4" />Sign in / Create account</button>}
                </div>
              )}
            </div>
            <button onClick={() => setCartOpen(true)} data-fx="cart" className={iconBtn} aria-label={`Shopping cart, ${totalItems} item${totalItems === 1 ? '' : 's'}`}>
              <ShoppingCart className="h-[22px] w-[22px]" />
              {totalItems > 0 && <span className={badge}>{totalItems}</span>}
            </button>
          </div>
        </div>
        {/* Phones: always-visible search bar under the logo row; tapping it opens the full-screen search */}
        <div className={`grid transition-[grid-template-rows] duration-200 ease-out lg:hidden ${compact ? 'grid-rows-[0fr]' : 'grid-rows-[1fr]'}`} aria-hidden={compact}>
         <div className="overflow-hidden">
          <div className="px-3 pb-3">
          <button type="button" onClick={() => setSearchOpen(true)} aria-label="Search jewellery" tabIndex={compact ? -1 : 0}
            className="flex h-12 w-full items-center justify-between rounded-full border border-cream-400 bg-white pl-5 pr-4 text-left text-[15px] text-ink/55 shadow-[inset_0_2px_3px_rgba(60,40,10,.10),0_10px_18px_-8px_rgba(60,40,10,.38)] active:translate-y-px active:shadow-[inset_0_2px_4px_rgba(60,40,10,.15)]">
            <span ref={mobileLabel} className="truncate">{staticHint}</span>
            <Search className="h-5 w-5 shrink-0 text-ink/70" aria-hidden />
          </button>
          </div>
         </div>
        </div>
        <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
      </div>
      
      {/* Mobile menu: opens under the header; the three lines above turn into the X, the list drops in one by one */}
      {menuMounted && (
        <div className="fixed inset-0 z-[1] lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className={`absolute inset-0 bg-ink/60 ${menuOpen ? 'menu-fade-in' : 'menu-fade-out'}`} onClick={() => setMenuOpen(false)} />
          <aside style={{ paddingTop: menuTop }} className={`jaali-teal absolute inset-y-0 left-0 flex w-[84%] max-w-[340px] flex-col text-cream-100 ${menuOpen ? 'animate-slide-in-left' : 'menu-slide-out'}`}>
            <nav className="flex-1 overflow-y-auto px-2 py-3">
              {[...NAV, { label: 'Wishlist', href: '/wishlist', match: 'wishlist' }, { label: 'My orders', href: '/orders', match: 'orders' }].map((n, i) => (
                <a key={n.label} href={n.href} style={{ animationDelay: `${120 + i * 70}ms` }} className="menu-item block rounded px-4 py-3.5 font-display text-sm tracking-[0.12em] hover:bg-white/10">{n.label.toUpperCase()}</a>
              ))}
              {isAdmin && <a href="/admin" style={{ animationDelay: `${120 + NAV.length * 70 + 140}ms` }} className="menu-item block rounded px-4 py-3.5 font-display text-sm tracking-[0.12em] text-gold-200 hover:bg-white/10">ADMIN PANEL</a>}
            </nav>
            <div className="menu-item border-t border-gold-400/30 p-4" style={{ animationDelay: `${120 + (NAV.length + 2) * 70}ms` }}>
              {signedIn
                ? <button onClick={() => { void signOut(); setMenuOpen(false); }} className="min-h-11 w-full rounded border border-gold-400/60 text-sm text-gold-200">Sign out</button>
                : <button onClick={() => { setMenuOpen(false); onSignIn(); }} className="min-h-11 w-full rounded bg-gold-400 text-sm font-medium text-ink">Sign in / Create account</button>}
            </div>
          </aside>
        </div>
      )}
    </header>
  );
}
