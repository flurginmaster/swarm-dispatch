import { test } from 'vitest';
import { appendFileSync } from 'node:fs';
import { LEVELS, levelSeed } from '../src/sim/levels';
import { createSim, player, rivalFleet, runToEnd, withDefaults, RIVAL } from '../src/sim/sim';
import { TPS } from '../src/sim/grid';
import type { Settings, Sim } from '../src/sim/types';
/**
 * Contested Ground: each stance of the rival against each response of the player's haulers, over 40 seeds
 * (SEEDS), with the mission's own seed: the player's share of the field, how often the player came out ahead,
 * each fleet's ore, loads the guards knocked loose, pushes, and how long the run took. Writes to OUT (a file),
 * or prints. RIVAL_TUNE overrides RIVAL tunables, RIVAL_FLEET the rival's FleetSpec. See docs/rival-fleets.md.
 * Run with `npx vitest run --config studies/vitest.config.ts studies/rivals.study.ts`.
 */
test('rivals', () => {
  const out = (l: string) => (process.env.OUT ? appendFileSync(process.env.OUT, l) : process.stdout.write(l));
  const li = LEVELS.findIndex((l) => l.id === 'contested-ground');
  const level = { ...LEVELS[li] };
  Object.assign(RIVAL, JSON.parse(process.env.RIVAL_TUNE ?? '{}'));
  if (process.env.RIVAL_FLEET) { const o = JSON.parse(process.env.RIVAL_FLEET); level.fleets = level.fleets!.map((f) => ({ ...f, ...o, defaults: { ...f.defaults, ...o.defaults } })); }
  const n = Number(process.env.SEEDS ?? 40);
  const seeds = Array.from({ length: n }, (_, k) => 1000 + k * 7919);
  const share = (s: Sim) => { const all = s.fleets.reduce((m, f) => m + f.delivered, 0); return all ? player(s).delivered / all : 0; };
  const run = (p: Partial<Settings>, seed: number) => runToEnd(createSim(level, withDefaults(level, { ...level.defaults, ...p }), seed));
  for (const rival of ['passive', 'pushy', 'hostile'] as const) for (const contest of ['share', 'avoid'] as const) {
    const rs = seeds.map((seed) => run({ rival, contest }, seed));
    const sh = rs.map(share);
    const own = run({ rival, contest }, levelSeed(li));
    const avg = (f: (s: Sim) => number) => (rs.reduce((m, s) => m + f(s), 0) / n).toFixed(1);
    out(`${rival} | ${contest} | share ${(sh.reduce((a, b) => a + b, 0) / n * 100).toFixed(1)}% | you ahead ${sh.filter((x) => x > 0.5).length}/${n} | you ${avg((s) => player(s).delivered)} rival ${avg((s) => rivalFleet(s)!.delivered)} | knocks ${avg((s) => s.knocks)} shoves ${avg((s) => s.shoves)} | ends ${avg((s) => s.tick / TPS)} s, mined out ${rs.filter((s) => s.tick < s.limit).length}/${n} | own ${(share(own) * 100).toFixed(0)}%\n`);
  }
});
