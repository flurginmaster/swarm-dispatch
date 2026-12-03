import { TPS } from './grid';
import { TRACE_EVERY } from './sim';
import type { Sim } from './types';

/**
 * Booms and busts in a growing colony (docs/growth.md): the turning points of its population over a run, and
 * the shape they make. Shared by the growth studies, Boom and Bust's lesson check and its run report.
 */

export interface Turn {
  kind: 'peak' | 'trough';
  /** Seconds into the run. */
  t: number;
  /** Agents alive then. */
  v: number;
}

export type Shape = 'extinct' | 'collapse' | 'cycles' | 'steady';

/** A swing counts only if it moves the colony by this share of its last peak, and by at least `MIN_SWING` agents. */
export const SWING = 0.25;
export const MIN_SWING = 3;

/** Living agents (beacons apart) at each growth sample. */
export const populations = (s: Sim) => s.trace.growth.map((g) => Object.values(g.pop).reduce((a, b) => a + (b ?? 0), 0));

/** Seconds between growth samples. Read when used: sim.ts imports this module too. */
const step = () => TRACE_EVERY / TPS;

/**
 * Peaks and troughs of a population series: a peak is confirmed once the colony has fallen from it by a swing,
 * a trough once it has climbed back from it by a swing. A swing is `SWING` of the last peak, and at least `MIN_SWING`.
 * A fall still under way when the run ends confirms the peak before it once it has gone a swing.
 */
export function turns(p: number[]): Turn[] {
  const out: Turn[] = [];
  if (!p.length) return out;
  let rising = true;
  let ext = p[0];
  let at = 0;
  let lastPeak = p[0];
  const swing = () => Math.max(MIN_SWING, SWING * lastPeak);
  for (let i = 1; i < p.length; i++) {
    const v = p[i];
    if (rising) {
      if (v >= ext) [ext, at] = [v, i];
      else if (ext - v >= Math.max(MIN_SWING, SWING * ext)) {
        out.push({ kind: 'peak', t: at * step(), v: ext });
        lastPeak = ext;
        [rising, ext, at] = [false, v, i];
      }
    } else {
      if (v <= ext) [ext, at] = [v, i];
      else if (v - ext >= swing()) {
        out.push({ kind: 'trough', t: at * step(), v: ext });
        [rising, ext, at] = [true, v, i];
      }
    }
  }
  return out;
}

export interface Cycles {
  shape: Shape;
  turns: Turn[];
  /** Booms: confirmed peaks. */
  booms: number;
  /** Average seconds from one peak to the next, if there were two. */
  period: number | null;
  /** Average trough as a share of the peak before it: how deep the busts went. */
  depth: number | null;
  /** Largest population, and the one the run ended with. */
  peak: number;
  end: number;
  /** Average population over the run. */
  mean: number;
}

/**
 * The shape of a colony's run: extinct (nobody left); cycles (two booms or more, each followed by a bust);
 * collapse (one boom, and it ended below a third of its peak); steady (none of these).
 */
export function cycles(s: Sim): Cycles {
  const p = populations(s);
  const t = turns(p);
  const peaks = t.filter((x) => x.kind === 'peak');
  const peak = p.length ? Math.max(...p) : 0;
  const end = p[p.length - 1] ?? 0;
  const mean = p.length ? p.reduce((a, b) => a + b, 0) / p.length : 0;
  const period = peaks.length > 1 ? (peaks[peaks.length - 1].t - peaks[0].t) / (peaks.length - 1) : null;
  const falls = t.flatMap((x, k) => (x.kind === 'trough' && k > 0 ? [x.v / t[k - 1].v] : []));
  const depth = falls.length ? falls.reduce((a, b) => a + b, 0) / falls.length : null;
  const shape: Shape = !end ? 'extinct' : peaks.length >= 2 ? 'cycles' : end < peak / 3 ? 'collapse' : 'steady';
  return { shape, turns: t, booms: peaks.length, period, depth, peak, end, mean };
}
