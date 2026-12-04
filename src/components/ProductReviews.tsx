import { Star } from 'lucide-react';
import { orderReviews, summarize, type Review } from '@/lib/reviews';

export function Stars({ value, className = 'h-4 w-4' }: { value: number; className?: string }) {
  return (
    <span className="inline-flex" aria-hidden>
      {[1, 2, 3, 4, 5].map((n) => <Star key={n} className={`${className} ${n <= Math.round(value) ? 'fill-gold-500 text-gold-500' : 'text-gold-500/40'}`} />)}
    </span>
  );
}

const when = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });

/** Real reviews only. With none yet it says so plainly and explains who can review; no stars are shown. */
export function ProductReviews({ reviews }: { reviews: Review[] }) {
  const { count, avg } = summarize(reviews);
  return (
    <section id="reviews" aria-labelledby="reviews-h" className="mx-auto mt-14 max-w-3xl px-4">
      <h2 id="reviews-h" className="font-display text-xl tracking-wide text-onyx-300">Customer reviews</h2>
      {count === 0 ? (
        <p className="mt-3 text-[15px] leading-7 text-ink/75">No reviews yet. Only customers who have received this piece can review it, so every review here is from a real buyer.</p>
      ) : (
        <>
          <p className="mt-3 flex items-center gap-3"><span className="text-3xl font-semibold text-ink">{avg.toFixed(1)}</span><Stars value={avg} className="h-5 w-5" /><span className="text-sm text-ink/65">{count} review{count === 1 ? '' : 's'} from verified buyers</span></p>
          <ul className="mt-5 divide-y divide-gold-500/20">
            {orderReviews(reviews).map((r) => (
              <li key={r.id} className="py-5">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1"><Stars value={r.rating} /><span className="text-sm font-medium text-ink">{r.display_name}</span><span className="text-xs text-ink/55">Verified buyer · {when(r.created_at)}</span></div>
                <p className="mt-2 whitespace-pre-line text-[15px] leading-7 text-ink/85">{r.body}</p>
                {r.photo_urls.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {r.photo_urls.map((u) => <a key={u} href={u} target="_blank" rel="noopener noreferrer"><img src={u} alt={`Photo from ${r.display_name}`} loading="lazy" width={96} height={96} className="h-24 w-24 rounded object-cover" /></a>)}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
