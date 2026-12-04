import { go, productHref } from '@/lib/router';
import { imgVariant } from '@/utils/images';
import { useEffect, useMemo } from 'react';
import { X, Plus, Minus, Trash2, ShoppingCart } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { formatINR } from '@/utils/format';
import { useProducts } from '@/context/ProductsContext';
import { useStoreConfig } from '@/lib/storeConfig';

interface CartDrawerProps {
  onCheckout: () => void;
}

export function CartDrawer({ onCheckout }: CartDrawerProps) {
  const { ensureFresh, products } = useProducts();
  const { num } = useStoreConfig();
  const { items, isCartOpen, setCartOpen, updateQuantity, removeFromCart, addToCart, totalPrice, totalItems } = useCart();

  // the cart shows the live stock and price, not the cached list
  useEffect(() => { if (isCartOpen) void ensureFresh(); }, [isCartOpen, ensureFresh]);

  useEffect(() => {
    if (!isCartOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setCartOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isCartOpen, setCartOpen]);

  const shipFee = num('shipping_fee');
  const freeOver = num('free_shipping_threshold');
  const gap = freeOver > 0 && shipFee > 0 ? Math.max(0, freeOver - totalPrice) : 0;

  // Real, in-stock pieces that are not in the cart yet: the ones that close the gap to free delivery
  // (closest price first). Nothing is invented or scored; it is only a price match.
  const closers = useMemo(() => {
    if (gap <= 0) return [];
    const inCart = new Set(items.map((i) => i.product.id));
    const ok = products.filter((p) => p.stock > 0 && !inCart.has(p.id) && p.selling_price > 0);
    const over = ok.filter((p) => p.selling_price >= gap).sort((a, b) => a.selling_price - b.selling_price);
    const under = ok.filter((p) => p.selling_price < gap).sort((a, b) => b.selling_price - a.selling_price);
    return [...over, ...under].slice(0, 2);
  }, [gap, items, products]);

  if (!isCartOpen) return null;

  const stepBtn =
    'w-9 h-9 border border-onyx-300/30 flex items-center justify-center text-onyx-300 hover:bg-onyx-300 hover:text-gold-100 transition-colors disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-onyx-300';

  return (
    <>
      <div className="fixed inset-0 z-50 bg-onyx-500/60 animate-fade-in" onClick={() => setCartOpen(false)} />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart"
        className="fixed right-0 top-0 bottom-0 z-50 flex w-full max-w-[440px] flex-col bg-cream-100 shadow-medium animate-slide-in-right"
      >
        <div className="flex items-center justify-between border-b border-gold-400/30 px-5 py-4">
          <h2 className="font-display text-2xl text-onyx-300">
            Your cart{totalItems > 0 && <span className="ml-2 text-base text-onyx-100">({totalItems})</span>}
          </h2>
          <button onClick={() => setCartOpen(false)} aria-label="Close cart" className="p-2 text-onyx-300 hover:text-gold-500 transition-colors">
            <X className="h-5 w-5" />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
            <div className="flex h-24 w-20 items-end rounded-t-full justify-center border border-gold-400/50 pb-5">
              <ShoppingCart className="h-6 w-6 text-gold-500" aria-hidden />
            </div>
            <p className="mt-6 font-display text-xl text-onyx-300">Your cart is empty</p>
            <p className="mt-2 text-onyx-100">Pick a piece from the collection and it will wait for you here.</p>
            <button onClick={() => { setCartOpen(false); go('/shop'); }} className="mt-6 min-h-11 rounded bg-onyx-300 px-8 text-sm font-medium text-gold-100 hover:bg-onyx-200 transition-colors">
              Browse the collection
            </button>
          </div>
        ) : (
          <>
            <ul className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
              {items.map((item) => (
                <li key={item.product.id} className="flex gap-4 border-b border-gold-400/20 pb-5 last:border-0">
                  <div className="jewel-panel h-24 w-[76px] flex-shrink-0 overflow-hidden rounded-t-full border border-gold-500">
                    <img src={imgVariant(item.product.image_url, 'sm')} alt={item.product.title} width={80} height={80} loading="lazy" className="h-full w-full object-cover" />
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-[15px] leading-snug text-ink line-clamp-2"><a href={productHref(item.product)} onClick={() => setCartOpen(false)}>{item.product.title}</a></h3>
                        <p className="mt-0.5 text-sm text-onyx-100">{formatINR(item.product.selling_price)} each</p>
                      </div>
                      <button onClick={() => removeFromCart(item.product.id)} aria-label={`Remove ${item.product.title}`} className="p-1.5 text-onyx-100 hover:text-accent-wine transition-colors">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="mt-auto flex items-center justify-between pt-3">
                      <div className="flex items-center">
                        <button onClick={() => updateQuantity(item.product.id, item.quantity - 1)} disabled={item.quantity <= 1} aria-label="Decrease quantity" className={stepBtn}>
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-10 text-center text-sm font-medium text-onyx-300" aria-live="polite">{item.quantity}</span>
                        <button onClick={() => updateQuantity(item.product.id, item.quantity + 1)} disabled={item.quantity >= item.product.stock} aria-label="Increase quantity" className={stepBtn}>
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <span className="font-display text-lg text-onyx-300">{formatINR(item.product.selling_price * item.quantity)}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            {freeOver > 0 && shipFee > 0 && (
              <div className="border-t border-gold-400/30 bg-cream-50 px-5 pt-4">
                <p className="text-sm text-onyx-300" role="status">
                  {gap > 0 ? <>Add <b>{formatINR(gap)}</b> more for <b>free delivery</b></> : <b className="text-[#1B6E45]">You have free delivery on this order</b>}
                </p>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-gold-400/25" role="progressbar" aria-valuemin={0} aria-valuemax={freeOver} aria-valuenow={Math.min(totalPrice, freeOver)} aria-label="Progress to free delivery">
                  <div className={`h-full rounded-full transition-all duration-500 ${gap > 0 ? 'bg-gold-500' : 'bg-[#1B6E45]'}`} style={{ width: `${Math.min(100, (totalPrice / freeOver) * 100)}%` }} />
                </div>
                {closers.length > 0 && (
                  <ul className="mt-3 space-y-2" aria-label="Pieces that complete free delivery">
                    {closers.map((p) => (
                      <li key={p.id} className="flex items-center gap-3">
                        <img src={imgVariant(p.image_url, 'sm')} alt="" width={44} height={44} loading="lazy" className="h-11 w-11 flex-shrink-0 rounded object-cover" />
                        <a href={productHref(p)} onClick={() => setCartOpen(false)} className="min-w-0 flex-1 text-[13px] leading-snug text-ink"><span className="line-clamp-1">{p.title}</span><span className="text-ink/65">{formatINR(p.selling_price)}</span></a>
                        <button onClick={() => addToCart(p, 1)} className="min-h-9 rounded border border-onyx-300 px-3 text-xs font-medium text-onyx-300 hover:bg-onyx-300 hover:text-gold-100">ADD</button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            <div className="space-y-3 bg-cream-50 px-5 py-5 border-t border-gold-400/30">
              <div className="flex items-baseline justify-between">
                <span className="text-onyx-100">Subtotal</span>
                <span className="font-display text-2xl text-onyx-300">{formatINR(totalPrice)}</span>
              </div>
              <p className="text-sm text-onyx-100">Delivery charges and coupons are applied at checkout. You will sign in before paying.</p>
              <button onClick={onCheckout} className="min-h-12 w-full rounded bg-onyx-300 font-display text-sm tracking-[0.12em] text-gold-100 hover:bg-onyx-200 transition-colors">
                CHECKOUT
              </button>
            </div>
          </>
        )}
      </aside>
    </>
  );
}
