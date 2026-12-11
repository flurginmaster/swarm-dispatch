import { writeFileSync } from 'node:fs';
import { test } from 'vitest';
import { LEVELS, levelSeed } from '../src/sim/levels';
import { HAUL, VARY, createSim, routeOpen, runToEnd, withDefaults, player } from '../src/sim/sim';
import type { Sim } from '../src/sim/types';

/**
 * How much differences between agents change the game. Not part of the test suite: run it with
 * `npm run study:variation`. Each row sets VARY (and HAUL) and runs every mission on its own seed
 * plus STUDY_SEEDS more (default 20). STUDY_ONLY limits it to some groups, for example
 * STUDY_ONLY=pull. The table is printed, and also written to STUDY_OUT if set. See docs/variation.md.
 */
type Knobs = { vary?: Partial<typeof VARY>; haul?: Partial<typeof HAUL> };
const BASE_VARY = { ...VARY };
const BASE_HAUL = { ...HAUL };

function run(li: number, k: Knobs, seed: number): Sim {
  Object.assign(VARY, BASE_VARY, k.vary);
  Object.assign(HAUL, BASE_HAUL, k.haul);
  const level = LEVELS[li];
  const s = runToEnd(createSim(level, withDefaults(level, level.defaults), seed));
  Object.assign(VARY, BASE_VARY);
  Object.assign(HAUL, BASE_HAUL);
  return s;
}

/** Share of ore delivered from the busiest deposit: 1/3 is even on a three-deposit map, 1 is all from one. */
const busiest = (s: Sim) => {
  const d = s.trace.deposits.map((t) => t.delivered);
  const n = d.reduce((a, b) => a + b, 0);
  return n ? Math.max(...d) / n : 0;
};

test('variation study', () => {
  const seeds = Number(process.env.STUDY_SEEDS ?? 20);
  const only = process.env.STUDY_ONLY;
  const rows: [string, string, Knobs, number[]][] = [];
  const all = LEVELS.map((_, i) => i);
  const sg = [LEVELS.findIndex((l) => l.id === 'shifting-ground')];
  const add = (group: string, label: string, k: Knobs, levels = all) => rows.push([group, label, k, levels]);
  for (const p of [0, 1, 4, 16, 1000]) add('pull', `pull ${p}`, { haul: { pull: p } }, sg);
  // Every row sets both spreads, so a row means the same whatever VARY's defaults are.
  add('base', 'all alike', { vary: { speed: 0, capacity: 0 } });
  for (const per of ['agent', 'act'] as const) {
    for (const v of [0.1, 0.2, 0.4]) add('speed', `speed ±${v * 100}% per ${per}`, { vary: { speed: v, capacity: 0, per } });
    for (const v of [0.2, 0.4]) add('capacity', `capacity ±${v * 100}% per ${per}`, { vary: { speed: 0, capacity: v, per } });
    add('both', `both ±20% per ${per}`, { vary: { speed: 0.2, capacity: 0.2, per } });
  }
  const lines = ['group    | setting                    | mission          | win   | ore    | ore sd | win at | open | wait | busiest deposit'];
  const pct = (v: number) => `${Math.round(v * 100)}%`;
  for (const [group, label, k, levels] of rows) {
    if (only && !only.split(',').includes(group)) continue;
    for (const li of levels) {
      const level = LEVELS[li];
      const runs = [levelSeed(li), ...Array.from({ length: seeds }, (_, n) => 1000 + n * 7919)].map((seed) => run(li, k, seed));
      const avg = (f: (s: Sim) => number) => runs.reduce((n, s) => n + f(s), 0) / runs.length;
      const ore = avg((s) => player(s).delivered);
      const sd = Math.sqrt(avg((s) => (player(s).delivered - ore) ** 2));
      lines.push(
        [
          group.padEnd(8),
          label.padEnd(26),
          level.id.padEnd(16),
          (level.experiment ? '—' : pct(avg((s) => (s.over === 'win' ? 1 : 0)))).padStart(5),
          ore.toFixed(1).padStart(6),
          sd.toFixed(1).padStart(6),
          (() => { const w = runs.filter((s) => s.over === 'win'); return w.length ? (w.reduce((n, s) => n + s.tick, 0) / w.length / 10).toFixed(0) + ' s' : '—'; })().padStart(6),
          (level.route ? pct(avg(routeOpen)) : '—').padStart(4),
          pct(avg((s) => (s.agentTicks ? s.waitTicks / s.agentTicks : 0))).padStart(4),
          pct(avg(busiest)),
        ].join(' | '),
      );
    }
  }
  console.log(lines.join('\n'));
  if (process.env.STUDY_OUT) writeFileSync(process.env.STUDY_OUT, lines.join('\n') + '\n');
}, 3_600_000);
