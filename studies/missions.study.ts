import { writeFileSync } from 'node:fs';
import { test } from 'vitest';
import { LEVELS, levelSeed } from '../src/sim/levels';
import { LESSONS, judge } from '../src/sim/lessons';
import { REACH, createSim, player, runToEnd, withDefaults } from '../src/sim/sim';
import { TPS } from '../src/sim/grid';
import type { Settings, Sim } from '../src/sim/types';

/**
 * Every mission at its defaults and on the other side of its lesson: how often each wins, and how the
 * lesson check comes out over 40 pairs of new dice (the evidence table in docs/lessons.md). Run with
 * `npx vitest run --config studies/vitest.config.ts studies/missions.study.ts`. STUDY_ONLY limits it to
 * some missions by id; PAIRS sets the number of pairs (default 40).
 */
test('missions', () => {
  if (process.env.REACH) [REACH.base, REACH.ore] = process.env.REACH.split(',').map(Number);
  const only = process.env.STUDY_ONLY?.split(',');
  const pairs = Number(process.env.PAIRS ?? 40);
  const seeds = Array.from({ length: pairs }, (_, k) => 1000 + k * 7919);
  const lines: string[] = [];
  const clock = (t: number) => `${Math.floor(t / TPS / 60)}:${String(Math.round(t / TPS) % 60).padStart(2, '0')}`;
  for (let li = 0; li < LEVELS.length; li++) {
    const level = LEVELS[li];
    if (only && !only.includes(level.id)) continue;
    const lesson = LESSONS[level.id];
    const run = (patch: Partial<Settings>, seed: number): Sim => {
      const d = level.defaults;
      return runToEnd(createSim(level, withDefaults(level, { ...d, ...patch, crew: { ...d.crew, ...patch.crew } }), seed));
    };
    const sum = (label: string, runs: Sim[]) => {
      const wins = runs.filter((s) => s.over === 'win');
      const ore = runs.reduce((n, s) => n + player(s).delivered, 0) / runs.length;
      const t = wins.length ? clock(wins.reduce((n, s) => n + s.tick, 0) / wins.length) : '-';
      return `${label}: wins ${wins.length}/${runs.length}, average win ${t}, ore ${ore.toFixed(1)}`;
    };
    const mine = seeds.map((seed) => run({}, seed));
    const ownMine = run({}, levelSeed(li));
    let line = `${level.id}: own seed ${ownMine.over ?? '-'} ${clock(ownMine.tick)} ${player(ownMine).delivered} ore | ${sum('defaults', mine)}`;
    const side = lesson?.other?.(withDefaults(level, level.defaults) as unknown as Settings);
    if (side && lesson.measure) {
      const other = seeds.map((seed) => run(side.patch, seed));
      const v = mine.map((s, k) => judge(lesson, side, s, other[k]).verdict);
      const n = (x: string) => v.filter((y) => y === x).length;
      const own = judge(lesson, side, ownMine, run(side.patch, levelSeed(li)));
      line += ` | ${sum(side.label, other)} | check: shown ${n('shown')}, against ${n('against')}, even ${n('even')}; own seed ${own.verdict} (${own.mineText} vs ${own.otherText})`;
    }
    lines.push(line);
    console.log(line);
  }
  console.log('\n' + lines.join('\n'));
  if (process.env.STUDY_OUT) writeFileSync(process.env.STUDY_OUT, lines.join('\n') + '\n');
});
