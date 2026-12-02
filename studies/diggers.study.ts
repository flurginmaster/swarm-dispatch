import { writeFileSync } from 'node:fs';
import { test } from 'vitest';
import { LEVELS, levelSeed } from '../src/sim/levels';
import { ROLES } from '../src/sim/roles';
import { DIG, createSim, player, routeOpen, runToEnd, withDefaults } from '../src/sim/sim';
import type { Settings, Sim } from '../src/sim/types';

/**
 * Balance study for the Shifting Ground experiment. Not part of the test suite: run it with
 * `npm run study:diggers`. Each row changes one thing from the mission's defaults and runs the
 * mission's own seed plus STUDY_SEEDS more (default 20). STUDY_ONLY limits it to some groups, for
 * example STUDY_ONLY=diggers,collapse. The table is printed, and also written to STUDY_OUT if set.
 * See docs/digger-balance.md for what the numbers mean.
 */
type Knobs = {
  cfg?: Partial<Settings>;
  role?: Partial<(typeof ROLES)['digger']>;
  dig?: Partial<typeof DIG>;
};

const BASE_ROLE = { ...ROLES.digger };
const BASE_DIG = { ...DIG };

function run(level: (typeof LEVELS)[number], k: Knobs, seed: number): Sim {
  Object.assign(ROLES.digger, BASE_ROLE, k.role);
  Object.assign(DIG, BASE_DIG, k.dig);
  const crew = { ...level.defaults.crew, ...k.cfg?.crew };
  const cfg = withDefaults(level, { ...level.defaults, ...k.cfg, crew });
  const s = runToEnd(createSim(level, cfg, seed));
  Object.assign(ROLES.digger, BASE_ROLE);
  Object.assign(DIG, BASE_DIG);
  return s;
}

/** Rubble left in the fault zone (the canyon) when the run ends: units, or (cells) cells it blocks. */
function canyon(s: Sim, cells = false): number {
  let n = 0;
  for (const [x0, y0, x1, y1] of s.level.faults ?? [])
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const i = s.grid.idx(x, y);
        if (s.rock[i] === 2) n += cells ? 1 : s.rubble[i];
      }
  return n;
}

test('digger study', () => {
  const i = LEVELS.findIndex((l) => l.id === 'shifting-ground');
  const level = LEVELS[i];
  const seeds = Number(process.env.STUDY_SEEDS ?? 20);
  const only = process.env.STUDY_ONLY;
  const rows: [string, string, Knobs][] = [];
  const add = (group: string, label: string, k: Knobs) => rows.push([group, label, k]);
  add('baseline', 'defaults', {});
  for (const n of [0, 2, 4, 8, 10]) add('diggers', String(n), { cfg: { crew: { digger: n } } });
  for (const n of [0, 2, 4, 6]) add('collapse', `${n}/min`, { cfg: { collapse: n } });
  add('collapse', '4/min, 10 diggers', { cfg: { collapse: 4, crew: { digger: 10 } } });
  for (const drop of ['heap', 'spread', 'carry'] as const) add('drop', drop, { cfg: { drop } });
  add('avoidPaths', 'off', { cfg: { avoidPaths: false } });
  for (const n of [2, 8]) add('openRock', String(n), { dig: { openRock: n } });
  for (const n of [1, 5]) add('spoilHeap', String(n), { dig: { spoilHeap: n } });
  for (const n of [30, 120]) add('clearMax', String(n), { dig: { clearMax: n } });
  for (const n of [2, 6]) add('vision', String(n), { role: { vision: n } });
  for (const n of [2, 8]) add('capacity', String(n), { role: { capacity: n } });
  for (const [a, b] of [[3, 4], [6, 8]]) add('speed', `${a}/${b} ticks`, { role: { stride: a, loadedStride: b } });
  add('pick', 'near', { dig: { pick: 'near' } });
  add('remember', 'off', { dig: { remember: false } });
  // The older drop rules' own tunables, under those rules.
  for (const n of [20, 80]) add('heap', 'pileLimit ' + n, { cfg: { drop: 'heap', pileLimit: n } });
  for (const n of [0, 24]) add('spread', 'pickDense ' + n, { cfg: { drop: 'spread' }, dig: { pickDense: n } });
  add('carry', 'carry 60', { cfg: { drop: 'carry' }, dig: { carryMax: 60 } });
  const lines: string[] = [
    'group      | setting          | own seed: open, end, ore   | open  | end   | ore   | fell | moved | churn | on path | piles | carry | canyon | cells | digger time: search/dig/carry/wait',
  ];
  const pct = (v: number) => `${Math.round(v * 100)}%`;
  for (const [group, label, k] of rows) {
    if (only && !only.split(',').includes(group)) continue;
    const own = run(level, k, levelSeed(i));
    const all = [own, ...Array.from({ length: seeds }, (_, n) => run(level, k, 1000 + n * 7919))];
    const avg = (f: (s: Sim) => number) => all.reduce((n, s) => n + f(s), 0) / all.length;
    const dig = all.reduce(
      (acc, s) => {
        for (const key of ['search', 'dig', 'carry', 'wait'] as const) acc[key] += s.trace.digging[key];
        return acc;
      },
      { search: 0, dig: 0, carry: 0, wait: 0 },
    );
    const dt = dig.search + dig.dig + dig.carry + dig.wait || 1;
    const dp = (v: number) => `${Math.round((v / dt) * 100)}`.padStart(2);
    const moved = avg((s) => s.trace.moved);
    const churn = avg((s) => (s.trace.moved ? (s.trace.moved - s.trace.fresh) / s.trace.moved : 0));
    lines.push(
      [
        group.padEnd(10),
        label.padEnd(16),
        `${pct(routeOpen(own)).padStart(4)}, ${pct(routeOpen(own, 1 / 3)).padStart(4)}, ${player(own).delivered} ore`.padEnd(26),
        pct(avg((s) => routeOpen(s))).padStart(5),
        pct(avg((s) => routeOpen(s, 1 / 3))).padStart(5),
        avg((s) => player(s).delivered).toFixed(1).padStart(5),
        avg((s) => s.trace.fell).toFixed(0).padStart(4),
        moved.toFixed(0).padStart(5),
        pct(churn).padStart(5),
        avg((s) => s.trace.onPath).toFixed(1).padStart(7),
        avg((s) => s.trace.newPiles).toFixed(0).padStart(5),
        avg((s) => (s.trace.drops ? s.trace.carryDist / s.trace.drops : 0)).toFixed(1).padStart(5),
        avg((s) => canyon(s)).toFixed(0).padStart(6),
        avg((s) => canyon(s, true)).toFixed(0).padStart(5),
        `${dp(dig.search)}/${dp(dig.dig)}/${dp(dig.carry)}/${dp(dig.wait)}`,
      ].join(' | '),
    );
  }
  console.log(lines.join('\n'));
  if (process.env.STUDY_OUT) writeFileSync(process.env.STUDY_OUT, lines.join('\n') + '\n');
}, 3_600_000);
