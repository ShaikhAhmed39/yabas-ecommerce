import { parseDays } from '@/lib/schema';

const DAY = 86_400_000;

/** Adds working days, skipping Sundays (couriers do not move parcels on Sundays). */
export function addWorkingDays(from: Date, days: number): Date {
  const d = new Date(from.getTime());
  let left = Math.max(0, Math.round(days));
  while (left > 0) {
    d.setTime(d.getTime() + DAY);
    if (d.getDay() !== 0) left -= 1;
  }
  return d;
}

/**
 * A real date range for "when will it arrive", built only from numbers the owner entered
 * (order processing time, delivery estimate) or the courier returned for this PIN code.
 * Returns null when there is nothing trustworthy to calculate from.
 */
export function expectedDelivery(
  cfg: { processing_time?: string; delivery_estimate?: string },
  courierDays?: number,
  now: Date = new Date(),
): { from: Date; to: Date } | null {
  const handling = parseDays(cfg.processing_time) ?? { min: 0, max: 0 };
  const transit = courierDays && courierDays > 0
    ? { min: courierDays, max: courierDays + 1 }
    : parseDays(cfg.delivery_estimate);
  if (!transit) return null;
  return { from: addWorkingDays(now, handling.min + transit.min), to: addWorkingDays(now, handling.max + transit.max) };
}

const fmt = new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });

export function formatDeliveryRange(r: { from: Date; to: Date }): string {
  const a = fmt.format(r.from);
  const b = fmt.format(r.to);
  return a === b ? a : `${a} – ${b}`;
}
