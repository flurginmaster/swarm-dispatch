import { TPS, step } from '../sim';
import type { Sim } from '../sim';

/** A run speed: times real time, or as fast as the frame budget allows. */
export type Speed = 1 | 2 | 4 | 8 | 16 | 64 | 'max';

/** Most milliseconds of sim stepping in one animation frame, so drawing and input stay smooth. */
export const FRAME_BUDGET_MS = 8;
/** The longest gap between frames counted as run time; a tab left in the background does not race to catch up. */
const MAX_GAP_MS = 100;

/**
 * Advances the sim for one animation frame. `acc` is the ticks owed, carried between frames. At a fixed speed it
 * grows with the time since the last frame; at Max the sim simply steps until the budget is spent. Either way it
 * stops once `budgetMs` of stepping has passed, and time it could not catch up on is dropped rather than carried,
 * so a slow machine runs slower instead of freezing. Returns the ticks still owed and how many it ran.
 */
export function runFrame(
  s: Sim,
  speed: Speed,
  acc: number,
  gapMs: number,
  now: () => number = () => performance.now(),
  budgetMs = FRAME_BUDGET_MS,
): { acc: number; ran: number } {
  const start = now();
  let ran = 0;
  if (s.over) return { acc: 0, ran };
  if (speed === 'max') {
    do {
      step(s);
      ran++;
    } while (!s.over && now() - start < budgetMs);
    return { acc: 0, ran };
  }
  acc += (Math.min(MAX_GAP_MS, gapMs) / 1000) * TPS * speed;
  while (acc >= 1 && !s.over) {
    step(s);
    acc--;
    ran++;
    if (now() - start >= budgetMs) {
      // Out of time: drop what is still owed, beyond the part of a tick that is carried anyway.
      acc = Math.min(acc, 1);
      break;
    }
  }
  return { acc: s.over ? 0 : acc, ran };
}
