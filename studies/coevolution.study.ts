import { appendFileSync } from 'node:fs';
import { test } from 'vitest';
import { TPS } from '../src/sim/grid';
import { LEVELS } from '../src/sim/levels';
import { createSim, recovery, step, withDefaults } from '../src/sim/sim';
import type { Level, MapBuilder, Sim } from '../src/sim/types';

/**
 * Co-evolution (phase G): two colonies under the same rules. Each breeds guards by alarm: a hauler a rival guard
 * knocked brings the hurt home, and the more alarm per hauler, the likelier a newborn is a guard (`Config.breed`). Each
 * also evolves its haulers' type (`Config.evolve`). Do both colonies' guard shares swing, both ways, in step? The
 * control breeds guards at a fixed chance, the first runs' average share, so it shows the colonies without the race.
 * Recovery (ore home per hauler-minute) is measured for the record; births no longer follow it.
 *
 * Over SEEDS seeds (`1000 + k × 7919`, default 10). Run with
 * `STUDY_OUT=coevo.out npx vitest run --config studies/vitest.config.ts studies/coevolution.study.ts`.
 * The mission's map and alarm: MAP=lanes HALF=30 THRESHOLD=0.05 THIN=8. Overrides: MAP (field, gate, lanes), HALF, THRESHOLD,
 * INHIBIT, BASE, ZONE, RR, RECHECK, WINDOW, MOST, FORCE, LIGHT and HEAVY (paces), MUT, RICH and THIN
 * (regrowth per minute), COST, UPKEEP, LIFE, CAP, START (store), CREW (starting haulers each), RUN, COMM.
 */
const E = (k: string, d: number) => Number(process.env[k] ?? d);
const S = (k: string, d: string) => process.env[k] ?? d;
const RUN = E('RUN', 1500);
const RICH = E('RICH', 40);
const THIN = E('THIN', 4);

/** Candidate maps: mirror images, your base at the left and the rival's at the right. */
const MAPS: Record<string, { rival: [number, number]; build: (g: MapBuilder) => void }> = {
  // A field of rich deposits between the bases, thin ore near each.
  field: {
    rival: [60, 21],
    build(g) {
      g.setBase(5, 21);
      for (const [x, y] of [[33, 12], [33, 30]]) g.dep(x, y, 1, 60, { per: RICH });
      for (const [x, y] of [[14, 10], [14, 32], [52, 10], [52, 32]]) g.dep(x, y, 0, 10, { per: THIN });
      for (const [x, y, r] of [[24, 21, 2], [42, 21, 2], [33, 4, 1], [33, 38, 1]]) g.blob(x, y, r);
    },
  },
  // One rich deposit halfway that both must work, thin ore near each base.
  gate: {
    rival: [60, 21],
    build(g) {
      g.setBase(5, 21);
      g.dep(33, 21, 1, 80, { per: RICH * 1.5 });
      for (const [x, y] of [[12, 12], [12, 30], [54, 12], [54, 30]]) g.dep(x, y, 0, 10, { per: THIN });
      for (const [x, y, r] of [[33, 12, 2], [33, 30, 2]]) g.blob(x, y, r);
    },
  },
  // Rich ore in three lanes across the middle, each reached through a narrows.
  lanes: {
    rival: [60, 21],
    build(g) {
      g.setBase(5, 21);
      g.rect(26, 0, 40, 6); g.rect(26, 10, 40, 17); g.rect(26, 25, 40, 32); g.rect(26, 36, 40, 41);
      for (const [x, y] of [[33, 8], [33, 21], [33, 34]]) g.dep(x, y, E('RR', 1), 40, { per: RICH * 0.7 });
      for (const [x, y] of [[14, 12], [14, 30], [52, 12], [52, 30]]) g.dep(x, y, 0, 10, { per: THIN });
    },
  },
};

function level(breeds: boolean, chance?: number): Level {
  const map = MAPS[S('MAP', 'field')];
  const base = LEVELS[0].defaults;
  return {
    ...LEVELS[0], id: 'coevolution-study', time: RUN, budget: E('CREW', 12), roles: ['hauler', 'guard'], quota: 0, size: 'medium',
    experiment: { question: '', look: [] }, growth: true, events: undefined, endsMinedOut: false, fixed: undefined,
    ore: { rule: 'regrow', recheck: E('RECHECK', 60) || undefined },
    fleets: [{ name: 'Rival', base: map.rival, opponent: true, roles: ['hauler', 'guard'], budget: E('CREW', 12), defaults: { crew: { guard: 0, scout: 0 }, contest: 'share' } }],
    defaults: {
      ...base, comm: S('COMM', 'radio') as 'radio', crew: { scout: 0, guard: 0 }, range: 10, hops: 1, memory: 60, curiosity: 0.1, policy: 1,
      rival: 'hostile', contest: 'share', aggression: 'hostile',
      evolve: { mutation: E('MUT', 0.1), fade: 0, fadeFor: 0 },
      breed: {
        halfLife: E('HALF', 60), threshold: E('THRESHOLD', 0.2), base: E('BASE', 0.03), most: E('MOST', 0.6), inhibit: E('INHIBIT', 0.5), window: 60, force: E('FORCE', 1), zone: E('ZONE', 0) || undefined,
        pace: [E('LIGHT', 0.6), E('HEAVY', 1.4)], chance,
      },
      growth: { cost: E('COST', 2), upkeep: E('UPKEEP', 0.5), life: E('LIFE', 90), cap: E('CAP', 80), start: E('START', 20), regrow: 0 },
    },
    build: map.build,
  };
}

interface Row { share: number[]; pop: number[]; type: number[]; rate: number[]; ore: number[]; knocks: number }

function runOne(lv: Level, seed: number): Row[] {
  const s: Sim = createSim(lv, withDefaults(lv), seed);
  const rows: Row[] = [];
  for (let t = 1; t <= RUN * TPS && !s.over; t++) {
    step(s);
    if (t % (10 * TPS) === 0) {
      const share: number[] = [], pop: number[] = [], type: number[] = [], rate: number[] = [];
      for (const f of s.fleets) {
        const mine = s.agents.filter((a) => a.fleet === f.id && a.role !== 'beacon');
        const h = mine.filter((a) => a.role === 'hauler');
        share.push(mine.length ? mine.filter((a) => a.role === 'guard').length / mine.length : 0);
        pop.push(mine.length);
        type.push(h.length ? h.reduce((n, a) => n + (a.gene ?? 0), 0) / h.length : NaN);
        rate.push(recovery(f) ?? NaN);
      }
      rows.push({ share, pop, type, rate, ore: s.fleets.map((f) => f.delivered), knocks: s.knocks });
    }
  }
  return rows;
}

const smooth = (v: number[], w: number) => v.map((_, i) => {
  const a = v.slice(Math.max(0, i - w), i + w + 1).filter((x) => !Number.isNaN(x));
  return a.length ? a.reduce((n, x) => n + x, 0) / a.length : NaN;
});

/** Swings of at least `amp` from the last turning point: a zigzag count. */
function swings(v: number[], amp: number): number {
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

function corr(a: number[], b: number[]): number {
  const p = a.map((x, i) => [x, b[i]]).filter(([x, y]) => !Number.isNaN(x) && !Number.isNaN(y));
  if (p.length < 3) return NaN;
  const ma = p.reduce((n, [x]) => n + x, 0) / p.length, mb = p.reduce((n, [, y]) => n + y, 0) / p.length;
  let ab = 0, aa = 0, bb = 0;
  for (const [x, y] of p) { ab += (x - ma) * (y - mb); aa += (x - ma) ** 2; bb += (y - mb) ** 2; }
  return aa && bb ? ab / Math.sqrt(aa * bb) : NaN;
}

/** The strongest positive correlation of `b` with `a` at a lag of up to `max` samples either way. */
function inStep(a: number[], b: number[], max: number): [number, number] {
  let best: [number, number] = [NaN, 0];
  for (let L = -max; L <= max; L++) {
    const c = L >= 0 ? corr(a.slice(0, a.length - L), b.slice(L)) : corr(a.slice(-L), b.slice(0, b.length + L));
    if (!Number.isNaN(c) && (Number.isNaN(best[0]) || c > best[0])) best = [c, L];
  }
  return best;
}

/** Candidate cycle tests: least swing of each guard share, least correlation, and greatest lag in 10 s samples. */
const TESTS: [number, number, number][] = [[0.15, 0.3, 18], [0.1, 0.5, 12], [0.15, 0.5, 12], [0.2, 0.5, 12]];

test('coevolution', () => {
  const out = process.env.STUDY_OUT!;
  const N = E('SEEDS', 10);
  const seeds = Array.from({ length: N }, (_, k) => 1000 + k * 7919);
  const keys = ['MAP', 'HALF', 'THRESHOLD', 'INHIBIT', 'BASE', 'MOST', 'FORCE', 'ZONE', 'RR', 'RECHECK', 'LIGHT', 'HEAVY', 'MUT', 'RICH', 'THIN', 'COST', 'UPKEEP', 'LIFE', 'CAP', 'START', 'CREW', 'RUN', 'COMM'];
  appendFileSync(out, `\n## ${keys.map((k) => `${k}=${process.env[k] ?? '-'}`).join(' ')}\n`);
  const f = (x: number) => (Number.isNaN(x) ? '-' : x.toFixed(2));
  // The share of agents that were guards in the runs that breed by alarm: the control's fixed chance, so it has as many on average.
  let lived = 0, guarded = 0;
  for (const breeds of [true, false]) {
    const chance = breeds ? undefined : guarded / Math.max(1, lived);
    appendFileSync(out, `\n${breeds ? 'Both breed guards by alarm' : `Control: each newborn a guard at a fixed chance of ${f(chance!)}, the first runs' average share`}, ${N} seeds\n\n| Seed | Guard share A: min / max, swings | B | In step (r, lag s) | Size A: min (0: died out, which ends the run) / max | B | Type A / B, mean | Recovery A / B, mean | Ore A / B | Knocks |\n|---|---|---|---|---|---|---|---|---|---|\n`);
    let cycles = 0;
    const strict = TESTS.map(() => 0);
    for (const seed of seeds) {
      const rows = runOne(level(breeds, chance), seed).slice(12);
      if (breeds) for (const r of rows) for (const k of [0, 1]) { lived += r.pop[k]; guarded += r.share[k] * r.pop[k]; }
      const sh = [0, 1].map((k) => smooth(rows.map((r) => r.share[k]), 3));
      const sw = sh.map((v) => swings(v, 0.1));
      const [c, L] = inStep(sh[0], sh[1], 18);
      const pop = [0, 1].map((k) => rows.map((r) => r.pop[k]));
      const mean = (g: (r: Row) => number) => { const v = rows.map(g).filter((x) => !Number.isNaN(x)); return v.reduce((n, x) => n + x, 0) / Math.max(1, v.length); };
      if (sw[0] >= 2 && sw[1] >= 2 && c > 0.3) cycles++;
      // Stricter tests, side by side: bigger swings, a closer match, a lag of 2 minutes at most.
      for (const [k, amp, r, lag] of TESTS.map((t, i) => [i, ...t] as const)) {
        const big = sh.map((v) => swings(v, amp));
        const [cc] = inStep(sh[0], sh[1], lag);
        if (big[0] >= 2 && big[1] >= 2 && cc > r) strict[k]++;
      }
      const last = rows[rows.length - 1];
      appendFileSync(out, `| ${seed} | ${f(Math.min(...sh[0]))} / ${f(Math.max(...sh[0]))}, ${sw[0]} | ${f(Math.min(...sh[1]))} / ${f(Math.max(...sh[1]))}, ${sw[1]} | ${f(c)}, ${L * 10} | ${rows.length + 12 < RUN / 10 ? 0 : Math.min(...pop[0])} / ${Math.max(...pop[0])} | ${Math.min(...pop[1])} / ${Math.max(...pop[1])} | ${f(mean((r) => r.type[0]))} / ${f(mean((r) => r.type[1]))} | ${f(mean((r) => r.rate[0]))} / ${f(mean((r) => r.rate[1]))} | ${last.ore[0]} / ${last.ore[1]} | ${last.knocks} |\n`);
    }
    appendFileSync(out, `\nCycling (both guard shares swing both ways by 0.1, in step at r > 0.3): ${cycles} of ${N}\n`);
    appendFileSync(out, `Stricter: ${TESTS.map(([amp, r, lag], k) => `swings ${amp}, r > ${r}, lag ≤ ${lag * 10} s: ${strict[k]}`).join('; ')}\n`);
    if (process.env.TRACE_SEED && breeds) {
      const rows = runOne(level(breeds), Number(process.env.TRACE_SEED));
      appendFileSync(out, `\nTrace, seed ${process.env.TRACE_SEED}, each minute: guard share A / B, size A / B, recovery A / B\n${rows.filter((_, i) => i % 6 === 5).map((r, i) => `${i + 1}: ${f(r.share[0])}/${f(r.share[1])} ${r.pop[0]}/${r.pop[1]} ${f(r.rate[0])}/${f(r.rate[1])}`).join('\n')}\n`);
    }
  }
});
