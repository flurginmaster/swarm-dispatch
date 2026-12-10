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

// ---------------------------------------------------------------- the guard race (Co-evolution)

/**
 * How the guard race is read (docs/coevolution.md): each colony's guard share (guards over all its agents), every
 * `every` seconds, from `skip` seconds in (the opening, before any colony has been hurt), averaged over `smooth`
 * samples either side. A race shows when both shares swing both ways by `swing` at least twice, and move in step:
 * correlated by more than `r` at some lag of up to `lag` seconds. These are the sweep's strict test.
 */
export const RACE = { every: 10, skip: 120, smooth: 3, swing: 0.15, least: 0.1, r: 0.3, lag: 180 };

/** A moving average, `w` samples either side, skipping gaps. */
export const smooth = (v: number[], w: number) => v.map((_, i) => {
  const a = v.slice(Math.max(0, i - w), i + w + 1).filter((x) => !Number.isNaN(x));
  return a.length ? a.reduce((n, x) => n + x, 0) / a.length : NaN;
});

/** Swings of at least `amp` from the last turning point: a zigzag count. */
export function swings(v: number[], amp: number): number {
  let n = 0, lo = v[0], hi = v[0], dir = 0;
  for (const x of v) {
    if (Number.isNaN(x)) continue;
    if (dir >= 0 && x > hi) hi = x;
    if (dir <= 0 && x < lo) lo = x;
    if (dir >= 0 && hi - x >= amp) { n++; dir = -1; lo = x; }
    else if (dir <= 0 && x - lo >= amp) { n++; dir = 1; hi = x; }
  }
  return n;
}

/** Pearson correlation over the samples both series have; NaN with fewer than 3, or a flat series. */
export function corr(a: number[], b: number[]): number {
  const p = a.map((x, i) => [x, b[i]]).filter(([x, y]) => !Number.isNaN(x) && !Number.isNaN(y));
  if (p.length < 3) return NaN;
  const ma = p.reduce((n, [x]) => n + x, 0) / p.length, mb = p.reduce((n, [, y]) => n + y, 0) / p.length;
  let ab = 0, aa = 0, bb = 0;
  for (const [x, y] of p) { ab += (x - ma) * (y - mb); aa += (x - ma) ** 2; bb += (y - mb) ** 2; }
  return aa && bb ? ab / Math.sqrt(aa * bb) : NaN;
}

/** The strongest correlation of `b` with `a` at a lag of up to `max` samples either way, and that lag (positive: `b` follows). */
export function inStep(a: number[], b: number[], max: number): [number, number] {
  let best: [number, number] = [NaN, 0];
  for (let L = -max; L <= max; L++) {
    const c = L >= 0 ? corr(a.slice(0, a.length - L), b.slice(L)) : corr(a.slice(-L), b.slice(0, b.length + L));
    if (!Number.isNaN(c) && (Number.isNaN(best[0]) || c > best[0])) best = [c, L];
  }
  return best;
}

export interface Race {
  /** Each colony's smoothed guard share, every RACE.every seconds from RACE.skip. */
  shares: number[][];
  /** Each colony's swings of RACE.swing, and of RACE.least. */
  swings: number[];
  small: number[];
  /** How closely the rival's share follows yours, and how many seconds behind (negative: ahead). */
  r: number;
  lag: number;
  /** Each colony's highest guard share. */
  peak: number[];
}

/** The guard race over a run of two colonies that breed guards (Config.breed), or null on any other run. */
export function guardRace(s: Sim): Race | null {
  const g = s.trace.growth;
  if (s.fleets.length < 2 || !g[g.length - 1]?.guards) return null;
  const every = Math.round(RACE.every / step());
  const raw = [0, 1].map((f) => {
    const out: number[] = [];
    for (let k = Math.round(RACE.skip / step()); k < g.length; k += every) {
      const c = g[k]?.guards?.[f];
      out.push(c && c.guards + c.haulers ? c.guards / (c.guards + c.haulers) : NaN);
    }
    return smooth(out, RACE.smooth);
  });
  const [r, L] = inStep(raw[0], raw[1], Math.round(RACE.lag / RACE.every));
  return {
    shares: raw,
    swings: raw.map((v) => swings(v, RACE.swing)),
    small: raw.map((v) => swings(v, RACE.least)),
    r, lag: L * RACE.every,
    peak: raw.map((v) => Math.max(0, ...v.filter((x) => !Number.isNaN(x)))),
  };
}
