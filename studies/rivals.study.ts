import { test } from 'vitest';
import { writeFileSync } from 'node:fs';
import { LEVELS, levelSeed } from '../src/sim/levels';
import { RIVAL, createSim, runToEnd, withDefaults } from '../src/sim/sim';
import { TPS } from '../src/sim/grid';
import type { Contest, RivalStance, Settings, Sim } from '../src/sim/types';

/**
 * Contested Ground: every rival stance against both responses, across seeds. Run with
 * `npx vitest run --config studies/vitest.config.ts studies/rivals.study.ts`. SEEDS sets the number of
 * seeds (default 40), QUOTA overrides the mission's quota, PATCH (JSON) changes other settings for every
 * run, and STUDY_OUT writes the table to a file.
 */
test('rivals', () => {
  const i = LEVELS.findIndex((l) => l.id === 'contested-ground');
  const level = { ...LEVELS[i] };
  if (process.env.QUOTA) level.quota = Number(process.env.QUOTA);
  const n = Number(process.env.SEEDS ?? 40);
  // RIVAL_TUNE (JSON) changes RIVAL tunables; LEVEL_RIVAL (JSON) changes the mission's rival crew.
  Object.assign(RIVAL, JSON.parse(process.env.RIVAL_TUNE ?? '{}'));
  if (process.env.LEVEL_RIVAL) level.rival = { ...level.rival!, ...JSON.parse(process.env.LEVEL_RIVAL) };
  const patch = JSON.parse(process.env.PATCH ?? '{}') as Partial<Settings>;
  const seeds = Array.from({ length: n }, (_, k) => 1000 + k * 7919);
  const lines = [`quota ${level.quota}, ${n} seeds, patch ${JSON.stringify(patch)}`, 'stance | response | wins | ore | rival ore | spilled | raids | shoves | own seed'];
  const clock = (t: number) => `${Math.floor(t / TPS / 60)}:${String(Math.round(t / TPS) % 60).padStart(2, '0')}`;
  for (const rival of ['passive', 'pushy', 'hostile'] as RivalStance[]) {
    for (const contest of ['share', 'avoid'] as Contest[]) {
      const run = (seed: number): Sim => {
        const d = level.defaults;
        return runToEnd(createSim(level, withDefaults(level, { ...d, ...patch, crew: { ...d.crew, ...patch.crew }, rival, contest }), seed));
      };
      const runs = seeds.map(run);
      const own = run(levelSeed(i));
      const avg = (f: (s: Sim) => number) => (runs.reduce((t, s) => t + f(s), 0) / runs.length).toFixed(1);
      const wins = runs.filter((s) => s.over === 'win').length;
      const line = `${rival} | ${contest} | ${wins}/${n} | ${avg((s) => s.delivered)} | ${avg((s) => s.rivalDelivered)} | ${avg((s) => s.spilled)} | ${avg((s) => s.raids)} | ${avg((s) => s.shoves)} | ${own.over} ${own.over === 'win' ? clock(own.tick) : own.delivered}`;
      lines.push(line);
      console.log(line);
    }
  }
  if (process.env.STUDY_OUT) writeFileSync(process.env.STUDY_OUT, lines.join('\n') + '\n');
});
