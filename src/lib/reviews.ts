import { useEffect, useState } from 'react';

/** A customer review as published on the site (approved by the owner; no user ids or e-mails). */
export interface Review {
  id: string;
  product_id: string;
  rating: number;
  body: string;
  photo_urls: string[];
  display_name: string;
  created_at: string;
}

export function summarize(reviews: Review[]): { count: number; avg: number } {
  const count = reviews.length;
  if (!count) return { count: 0, avg: 0 };
  return { count, avg: Math.round((reviews.reduce((n, r) => n + r.rating, 0) / count) * 10) / 10 };
}

/** Reviews with photos first, then newest. */
export function orderReviews(reviews: Review[]): Review[] {
  return [...reviews].sort((a, b) => (b.photo_urls.length > 0 ? 1 : 0) - (a.photo_urls.length > 0 ? 1 : 0) || b.created_at.localeCompare(a.created_at));
}

// One static file (built with the site, cached by Cloudflare). Visitors never query the database for reviews.
let cache: Promise<Review[]> | null = null;
function loadAll(): Promise<Review[]> {
  cache ??= fetch('/reviews.json')
    .then((r) => (r.ok ? (r.json() as Promise<Review[]>) : []))
    .then((d) => (Array.isArray(d) ? d : []))
    .catch(() => []);
  return cache;
}

export function useProductReviews(productId: string | undefined): Review[] {
  const [all, setAll] = useState<Review[]>([]);
  useEffect(() => { void loadAll().then(setAll); }, []);
  return productId ? all.filter((r) => r.product_id === productId) : [];
}
