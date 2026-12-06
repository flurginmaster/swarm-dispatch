import { appendFileSync } from 'node:fs';
import { test } from 'vitest';
import { TPS } from '../src/sim/grid';
import { LEVELS } from '../src/sim/levels';
import { createSim, GENE, player, step, withDefaults } from '../src/sim/sim';
import type { Evolve, Level, Sim } from '../src/sim/types';

/**
 * A colony that evolves (docs/evolution.md): on a test map with plentiful ore near base that fades, and thin ore far
 * away that does not, does the colony turn heavy while the near ore lasts, and light once it is scarce? And with the
 * fade off, does it stay heavy? Over SEEDS seeds (`1000 + k × 7919`, default 10). Run with
 * `STUDY_OUT=evolution.out npx vitest run --config studies/vitest.config.ts studies/evolution.study.ts`.
 * NEAR, FAR, MUT, FADE, FADE_FOR and RUN override the map and schedule.
 */
const E = (k: string, d: number) => Number(process.env[k] ?? d);
const RUN = E('RUN', 1500);
const NEAR = E('NEAR', 250);
const FAR = E('FAR', 4);

function level(fade: number): Level {
  const base = LEVELS[0].defaults;
  const evolve: Evolve = { mutation: E('MUT', 0.1), fade, fadeFor: E('FADE_FOR', 360) };
  return {
    ...LEVELS[0], id: 'evolution-study', time: RUN, budget: 42, roles: ['scout', 'hauler'], quota: 0, size: 'medium',
    experiment: { question: '', look: [] }, growth: true, events: undefined,
    ore: { rule: 'regrow', fadeTo: 6 / NEAR },
    defaults: {
      ...base, comm: 'radio', crew: { scout: 2 }, evolve,
      growth: { cost: 1, upkeep: 0, life: 90, cap: 42, start: 0, regrow: 0 },
    },
    build(g) {
      g.setBase(5, 21);
      for (const [x, y] of [[13, 16], [13, 26]]) g.dep(x, y, 1, 200, { per: NEAR, fades: true });
      for (const [x, y] of [[50, 6], [56, 14], [60, 21], [56, 28], [50, 36], [62, 34]]) g.dep(x, y, 0, 12, { per: FAR });
    },
  };
}

/** Per minute: the colony's mean type (0 light to 3 heavy), and ore per hauler-minute by type. */
function runOne(lv: Level, seed: number) {
  const s: Sim = createSim(lv, withDefaults(lv), seed);
  const rows: { type: number; rate: number[] }[] = [];
  let ore = [...player(s).oreBy];
  let time = new Array(GENE.types).fill(0);
  for (let t = 1; t <= RUN * TPS && !s.over; t++) {
    step(s);
    for (const a of s.agents) if (!a.fleet && a.role === 'hauler' && a.gene !== null) time[a.gene]++;
    if (t % (60 * TPS) === 0) {
      const h = s.agents.filter((a) => !a.fleet && a.role === 'hauler');
      const now = player(s).oreBy;
      rows.push({
        type: h.reduce((n, a) => n + a.gene!, 0) / Math.max(1, h.length),
        rate: now.map((o, k) => (time[k] > 5 * TPS ? ((o - ore[k]) / time[k]) * 60 * TPS : NaN)),
      });
      ore = [...now];
      time = new Array(GENE.types).fill(0);
    }
  }
  return rows;
}

test('evolution', () => {
  const out = process.env.STUDY_OUT!;
  const N = E('SEEDS', 10);
  const seeds = Array.from({ length: N }, (_, k) => 1000 + k * 7919);
  for (const fade of [E('FADE', 180), 0]) {
    const all = seeds.map((seed) => runOne(level(fade), seed));
    const M = all[0].length;
    const mean = (f: (r: (typeof all)[0][0]) => number, i: number) => {
      const v = all.map((rows) => f(rows[i])).filter((x) => !Number.isNaN(x));
      return v.reduce((n, x) => n + x, 0) / Math.max(1, v.length);
    };
    appendFileSync(out, `\n${fade ? `Near ore fades from ${fade} s over ${E('FADE_FOR', 360)} s` : 'Control: the near ore never fades'}, ${N} seeds\n\n| Minute | Mean type (0 light, 3 heavy) | Ore per hauler-minute, types 0 to 3 |\n|---|---|---|\n`);
    for (let i = 0; i < M; i++)
      appendFileSync(out, `| ${i + 1} | ${mean((r) => r.type, i).toFixed(2)} | ${[0, 1, 2, 3].map((k) => mean((r) => r.rate[k], i).toFixed(2)).join(' / ')} |\n`);
    const peak = all.map((rows) => Math.max(...rows.slice(0, 10).map((r) => r.type)));
    const end = all.map((rows) => rows[M - 1].type);
    appendFileSync(out, `\nPer seed, peak type in the first 10 minutes → type at the end: ${peak.map((p, k) => `${p.toFixed(2)}→${end[k].toFixed(2)}`).join(', ')}\n`);
  }
});
