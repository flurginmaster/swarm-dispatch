import { writeFileSync } from 'node:fs';
import { test } from 'vitest';
import { LEVELS, levelSeed } from '../src/sim/levels';
import { createSim, runToEnd, withDefaults } from '../src/sim/sim';
import type { Sim } from '../src/sim/types';

/**
 * Mimic (docs/mimic.md): a colony of mimics lives on ore that loaded haulers, misled by the scent of home, give it. How
 * suspicious the player's haulers are of a trail that disagrees with their own map, over 20 seeds (`1000 + k × 7919`)
 * and on the mission's own seed, at the default nest; and a baseline with no mimics. Run with
 * `STUDY_OUT=mimic.out npx vitest run --config studies/vitest.config.ts studies/mimic.study.ts`. Slow: about 20 minutes.
 * SEEDS sets the count, SUSPICIONS (a comma list) the rows, NEST the nest site.
 */
test('mimic', () => {
  const li = LEVELS.findIndex((l) => l.id === 'mimic');
  const level = LEVELS[li];
  const N = Number(process.env.SEEDS ?? 20);
  const seeds = Array.from({ length: N }, (_, k) => 1000 + k * 7919);
  const own = levelSeed(li);
  const nest = Number(process.env.NEST ?? 0);
  const SUSPICIONS = process.env.SUSPICIONS ? process.env.SUSPICIONS.split(',').map(Number) : [0, 0.05, 0.1, 0.2, 0.35, 0.5, 0.75, 1];
  const run = (suspicion: number, mimics: number, seed: number) =>
    runToEnd(createSim(level, withDefaults(level, { ...level.defaults, suspicion, mimics, nest }), seed));
  /** One run: ore each colony got, which died out first, how long the mimics outnumbered the host, and its crashes. */
  const measure = (s: Sim) => {
    const ser = s.trace.mimicSeries;
    const last = ser[ser.length - 1];
    let crashes = 0;
    let low = false;
    for (const p of ser) {
      if (p.host < 10 && !low) crashes++;
      low = p.host < 10;
    }
    return {
      mimics: s.trace.mimicry.given,
      host: s.fleets[0].delivered,
      hostDied: last.host === 0,
      // The mimics starved out with the host alive, which ends the run there.
      mimicsFirst: last.mimics === 0 && last.host > 0,
      outnumbered: ser.filter((p) => p.mimics > p.host).length / ser.length,
      crashes,
      peak: Math.max(...ser.map((p) => p.host)),
    };
  };
  const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
  const se = (v: number[]) => Math.sqrt(v.reduce((a, b) => a + (b - mean(v)) ** 2, 0) / (v.length - 1) / v.length);
  const base = seeds.map((seed) => measure(run(0, 0, seed)));
  const lines = [
    `Seeds: ${N}, and the mission's own seed (${own}). Run ${level.time} s, nest at ${level.mimic!.sites[nest].name}. Mimic ${JSON.stringify({ ...level.mimic, sites: undefined })}.`,
    '',
    `With no mimics your colony took home ${mean(base.map((r) => r.host)).toFixed(0)} ± ${se(base.map((r) => r.host)).toFixed(0)} ore, and peaked at ${mean(base.map((r) => r.peak)).toFixed(0)} agents.`,
    '',
    'Ore is the mean over seeds ± its standard error. Paired: the mimics\' ore less theirs at suspicion 0 on the same seed, and the share of seeds where it is higher.',
    '',
    '| Suspicion | Mimics\' ore | Paired vs 0 | Share of all ore | Your ore | Your peak | Mimics outnumber | Crashes below 10 | Host died | Mimics starved first | Own seed: mimics / yours |',
    '|---|---|---|---|---|---|---|---|---|---|---|',
  ];
  let zero: ReturnType<typeof measure>[] = [];
  for (const suspicion of SUSPICIONS) {
    const rows = seeds.map((seed) => measure(run(suspicion, level.defaults.mimics ?? 4, seed)));
    if (suspicion === SUSPICIONS[0]) zero = rows;
    const diff = rows.map((r, k) => r.mimics - zero[k].mimics);
    const up = rows.filter((r, k) => r.mimics > zero[k].mimics).length;
    const o = measure(run(suspicion, level.defaults.mimics ?? 4, own));
    const m = rows.map((r) => r.mimics);
    const h = rows.map((r) => r.host);
    lines.push(
      `| ${suspicion} | ${mean(m).toFixed(0)} ± ${se(m).toFixed(0)} | ${suspicion === SUSPICIONS[0] ? '–' : `${mean(diff) >= 0 ? '+' : ''}${mean(diff).toFixed(0)} ± ${se(diff).toFixed(0)} (${Math.round((100 * up) / N)}%)`} | ` +
        `${Math.round((100 * mean(m)) / (mean(m) + mean(h)))}% | ${mean(h).toFixed(0)} ± ${se(h).toFixed(0)} | ${mean(rows.map((r) => r.peak)).toFixed(0)} | ` +
        `${Math.round(100 * mean(rows.map((r) => r.outnumbered)))}% | ${mean(rows.map((r) => r.crashes)).toFixed(1)} | ${rows.filter((r) => r.hostDied).length}/${N} | ` +
        `${rows.filter((r) => r.mimicsFirst).length}/${N} | ${o.mimics} / ${o.host}${o.hostDied ? ' (both died)' : ''} |`,
    );
  }
  writeFileSync(process.env.STUDY_OUT ?? 'mimic.out', lines.join('\n') + '\n');
});
