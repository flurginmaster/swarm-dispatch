import { test } from 'vitest';
import { writeFileSync } from 'node:fs';
import { LEVELS, levelSeed } from '../src/sim/levels';
import { createSim, runToEnd, withDefaults, player, stats, SHUFFLE } from '../src/sim/sim';
import { TPS } from '../src/sim/grid';
import type { Settings, Sim } from '../src/sim/types';

/**
 * Every mission on Shuffle right of way: how often it wins, how much ore, how much agent time is spent
 * waiting, and how often agents give up on a jammed path. Run with
 * `npx vitest run --config studies/vitest.config.ts studies/shuffle.study.ts`.
 * STUDY_ONLY limits it to some missions by id, SEEDS sets the number of seeds (default 40), YIELD sets
 * the minimum head-on retreat in seconds (0 turns sustained yielding off), GIVE_UP sets SHUFFLE.giveUp
 * in seconds (0 turns detours off), POLICY compares another rule, and STUDY_OUT writes the table to a file.
 */
test('shuffle', () => {
  const only = process.env.STUDY_ONLY?.split(',');
  const n = Number(process.env.SEEDS ?? 40);
  if (process.env.YIELD !== undefined) SHUFFLE.yield = Number(process.env.YIELD) * TPS;
  if (process.env.GIVE_UP !== undefined) SHUFFLE.giveUp = Number(process.env.GIVE_UP) * TPS;
  if (process.env.REACH) SHUFFLE.reach = Number(process.env.REACH);
  if (process.env.HOLD) SHUFFLE.hold = Number(process.env.HOLD) * TPS;
  if (process.env.STRETCH) SHUFFLE.stretch = Number(process.env.STRETCH);
  const policy = Number(process.env.POLICY ?? 1) as Settings['policy'];
  const seeds = Array.from({ length: n }, (_, k) => 1000 + k * 7919);
  const lines: string[] = [`policy ${policy}, yield for at least ${SHUFFLE.yield / TPS} s, give up after ${SHUFFLE.giveUp / TPS} s, reach ${SHUFFLE.reach}, hold ${SHUFFLE.hold / TPS} s, stretch ${SHUFFLE.stretch}`];
  for (let li = 0; li < LEVELS.length; li++) {
    const level = LEVELS[li];
    if (only && !only.includes(level.id)) continue;
    const patch = JSON.parse(process.env.PATCH ?? "{}") as Partial<Settings>;
    const run = (seed: number): Sim => runToEnd(createSim(level, withDefaults(level, { ...level.defaults, ...patch, policy }), seed));
    const runs = seeds.map(run);
    const own = run(levelSeed(li));
    const wins = runs.filter((s) => s.over === 'win').length;
    const avg = (f: (s: Sim) => number) => runs.reduce((t, s) => t + f(s), 0) / runs.length;
    const line = `${level.id}: wins ${wins}/${n}, ore ${avg((s) => player(s).delivered).toFixed(1)}, waiting ${(avg((s) => stats(s).waitFrac) * 100).toFixed(1)}%, detours ${avg((s) => s.detours).toFixed(1)} | own seed ${own.over ?? '-'} ${player(own).delivered} ore`;
    lines.push(line);
    console.log(line);
  }
  if (process.env.STUDY_OUT) writeFileSync(process.env.STUDY_OUT, lines.join('\n') + '\n');
});
