import { writeFileSync } from 'node:fs';
import { test } from 'vitest';
import { LEVELS, levelSeed } from '../src/sim/levels';
import { LESSONS, judge, runWith } from '../src/sim/lessons';
import { createSim, player, withDefaults } from '../src/sim/sim';
import { cycles } from '../src/sim/cycles';
import type { Growth, Sim } from '../src/sim/types';

/**
 * Boom and Bust (docs/growth.md): how each setting of the colony's growth shapes its run on the mission's own map,
 * over 40 seeds (`1000 + k × 7919`) and the mission's own seed; then the lesson check from both sides. Run with
 * `STUDY_OUT=boom.out npx vitest run --config studies/vitest.config.ts studies/boom.study.ts`. SEEDS sets the count;
 * PART=k/n runs a share of the rows, to split it across processes (about 40 minutes in one).
 */
test('boom and bust', () => {
  const li = LEVELS.findIndex((l) => l.id === 'boom-and-bust');
  const level = LEVELS[li];
  const d = level.defaults.growth!;
  const N = Number(process.env.SEEDS ?? 40);
  const seeds = Array.from({ length: N }, (_, k) => 1000 + k * 7919);
  const base = createSim(level, withDefaults(level), levelSeed(li));
  const lines = [
    `Seeds: ${N}, and the mission's own seed (${levelSeed(li)}). Run ${level.time} s. Defaults ${JSON.stringify(d)}.`,
    '',
    '| Change | Cycles | Steady | Collapse | Extinct | Booms | Period (s) | Lowest after first boom | Peak | Mean | End | Ore home | Own seed |',
    '|---|---|---|---|---|---|---|---|---|---|---|---|---|',
  ];
  // PART=k/n runs every nth row from k (and the lesson check only in part 0), so the study can be split across processes.
  const [part, parts] = (process.env.PART ?? '0/1').split('/').map(Number);
  let r = -1;
  const row = (label: string, patch: Partial<Growth>) => {
    if (++r % parts !== part) return;
    const runs: Sim[] = seeds.map((seed) => runWith(base, { growth: { ...d, ...patch } }, seed));
    const own = cycles(runWith(base, { growth: { ...d, ...patch } }, levelSeed(li)));
    const cs = runs.map(cycles);
    const n = (shape: string) => cs.filter((c) => c.shape === shape).length;
    const avg = (f: (k: number) => number | null) => {
      const v = cs.map((_, k) => f(k)).filter((x): x is number => x != null);
      return v.length ? (v.reduce((a, b) => a + b, 0) / v.length).toFixed(1) : '-';
    };
    const lowest = (k: number) => {
      const t = cs[k].turns;
      return t.length ? Math.min(...t.filter((x) => x.kind === 'trough').map((x) => x.v), cs[k].end) : null;
    };
    lines.push(
      `| ${label} | ${n('cycles')} | ${n('steady')} | ${n('collapse')} | ${n('extinct')} | ${avg((k) => cs[k].booms)} | ${avg((k) => cs[k].period)} | ${avg(lowest)} | ` +
        `${avg((k) => cs[k].peak)} | ${avg((k) => cs[k].mean)} | ${avg((k) => cs[k].end)} | ${avg((k) => player(runs[k]).delivered)} | ${own.shape} |`,
    );
  };
  row('defaults', {});
  for (const cap of [100, 70, 50, 40, 30, 20]) row(`most agents ${cap}`, { cap });
  row('birth cost 6', { cost: 6 });
  row('working life 150 s', { life: 150 });
  row('working life 450 s', { life: 450 });
  row('upkeep 0.8', { upkeep: 0.8 });
  row('regrowth 1', { regrow: 1 });
  row('regrowth 4', { regrow: 4 });
  row('seepage 0.12', { seep: 0.12 });
  row('no seepage', { seep: 0 });

  const lesson = LESSONS[level.id];
  if (part === 0) lines.push('', '| Starting from | Compared with | Shown | Against | Even | Ore home, yours | Ore home, other | Own seed |', '|---|---|---|---|---|---|---|---|');
  for (const start of part === 0 ? [{}, lesson.other!(player(base).startCfg).patch] : []) {
    const s0 = createSim(level, withDefaults(level, { ...level.defaults, ...start }), levelSeed(li));
    const side = lesson.other!(player(s0).startCfg);
    let a = 0, b = 0;
    const v = seeds.map((seed) => {
      const m = runWith(s0, {}, seed), o = runWith(s0, side.patch, seed);
      a += player(m).delivered;
      b += player(o).delivered;
      return judge(lesson, side, m, o).verdict;
    });
    const own = judge(lesson, side, runWith(s0, {}, levelSeed(li)), runWith(s0, side.patch, levelSeed(li)));
    const n = (x: string) => v.filter((y) => y === x).length;
    lines.push(`| most agents ${player(s0).startCfg.growth!.cap} | ${side.label} | ${n('shown')} | ${n('against')} | ${n('even')} | ${(a / N).toFixed(0)} | ${(b / N).toFixed(0)} | ${own.verdict} (${own.mineText} vs ${own.otherText}) |`);
  }
  const out = lines.join('\n');
  if (process.env.STUDY_OUT) writeFileSync(process.env.STUDY_OUT, out + '\n');
  else console.log(out);
});
