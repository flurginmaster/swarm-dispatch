import { TPS } from '../sim';

/** Ticks to m:ss, rounding up so the clock never shows 0:00 early. */
export function formatTicks(ticks: number): string {
  const s = Math.max(0, Math.ceil(ticks / TPS));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export const pct = (v: number) => `${Math.round(v * 100)}%`;
/** A share to one decimal place, for fleets close enough that whole percents hide who is ahead. */
export const pct1 = (v: number) => `${(v * 100).toFixed(1)}%`;

export const starString = (n: number) => '★'.repeat(n) + '☆'.repeat(3 - n);
