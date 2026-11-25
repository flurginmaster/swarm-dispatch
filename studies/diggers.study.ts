import { writeFileSync } from 'node:fs';
import { test } from 'vitest';
import { LEVELS, levelSeed } from '../src/sim/levels';
import { ROLES } from '../src/sim/roles';
import { DIG, createSim, runToEnd, withDefaults } from '../src/sim/sim';
import type { Settings, Sim } from '../src/sim/types';

/**
 * Balance study for diggers on Shifting Ground. Not part of the test suite: run it with
 * `npm run study:diggers`. Each row changes one thing from the baseline (the mission's defaults
 * with 6 diggers) and runs the mission's own seed plus STUDY_SEEDS more (default 20). STUDY_ONLY
 * limits it to some groups, for example STUDY_ONLY=vision,capacity. The table is printed, and also
 * written to STUDY_OUT if set. See docs/digger-balance.md for what the numbers mean.
 */
type Knobs = {
  cfg?: Partial<Settings>;
  role?: Partial<(typeof ROLES)['digger']>;
  dig?: Partial<typeof DIG>;
};

/** The mission starts with too few diggers on purpose; the study starts from a fleet that can win. */
const BASELINE_DIGGERS = 6;
const BASE_ROLE = { ...ROLES.digger };
const BASE_DIG = { ...DIG };

function run(level: (typeof LEVELS)[number], k: Knobs, seed: number): Sim {
  Object.assign(ROLES.digger, BASE_ROLE, k.role);
  Object.assign(DIG, BASE_DIG, k.dig);
  const crew = { ...level.defaults.crew, digger: BASELINE_DIGGERS, ...k.cfg?.crew };
  const cfg = withDefaults(level, { ...level.defaults, ...k.cfg, crew });
  const s = runToEnd(createSim(level, cfg, seed));
  Object.assign(ROLES.digger, BASE_ROLE);
  Object.assign(DIG, BASE_DIG);
  return s;
}

test('digger study', () => {
  const i = LEVELS.findIndex((l) => l.id === 'shifting-ground');
  const level = LEVELS[i];
  const seeds = Number(process.env.STUDY_SEEDS ?? 20);
  const only = process.env.STUDY_ONLY;
  const rows: [string, string, Knobs][] = [];
  const add = (group: string, label: string, k: Knobs) => rows.push([group, label, k]);
  add('baseline', 'defaults', {});
  for (const n of [0, 2, 4, 8, 10, 12]) add('diggers', String(n), { cfg: { crew: { digger: n } } });
  for (const n of [4, 12, 20, 80, 160]) add('pileLimit', String(n), { cfg: { pileLimit: n } });
  for (const n of [2, 3, 6, 8]) add('vision', String(n), { role: { vision: n } });
  for (const n of [1, 2, 8]) add('capacity', String(n), { role: { capacity: n } });
  for (const [a, b] of [[3, 4], [5, 6], [6, 8]]) add('speed', `${a}/${b} ticks`, { role: { stride: a, loadedStride: b } });
  for (const n of [2, 3, 6]) add('dropReach', String(n), { dig: { dropReach: n } });
  for (const n of [2, 4]) add('digRate', String(n), { dig: { rate: n } });
  add('gather', 'off', { dig: { gather: false } });
  add('pick', 'near', { dig: { pick: 'near' } });
  for (const n of [4, 8, 10]) add('pick near', `${n} diggers`, { dig: { pick: 'near' }, cfg: { crew: { digger: n } } });
  const lines: string[] = [
    'group      | setting    | own seed                      | wins   | ore   | open s | churn | piles | dig time: search/dig/carry/wait | hauler wait',
  ];
  for (const [group, label, k] of rows) {
    if (only && !only.split(',').includes(group)) continue;
    const own = run(level, k, levelSeed(i));
    const all = [own, ...Array.from({ length: seeds }, (_, n) => run(level, k, 1000 + n * 7919))];
    const opened = (s: Sim) => s.trace.moments.find((m) => m.kind === 'opened')?.t;
    const avg = (f: (s: Sim) => number) => all.reduce((n, s) => n + f(s), 0) / all.length;
    const opens = all.map(opened).filter((t): t is number => t !== undefined);
    const dig = all.reduce(
      (acc, s) => {
        for (const key of ['search', 'dig', 'carry', 'wait'] as const) acc[key] += s.trace.digging[key];
        return acc;
      },
      { search: 0, dig: 0, carry: 0, wait: 0 },
    );
    const dt = dig.search + dig.dig + dig.carry + dig.wait || 1;
    const pc = (v: number) => `${Math.round((v / dt) * 100)}`.padStart(2);
    const churn = avg((s) => (s.trace.moved ? (s.trace.moved - s.trace.fromStart) / s.trace.moved : 0));
    const hWait = avg((s) => {
      const a = s.trace.activity;
      return a.wait / (a.search + a.lead + a.ore + a.wait || 1);
    });
    const ownOpen = opened(own);
    lines.push(
      [
        group.padEnd(10),
        label.padEnd(10),
        `${own.over} ${String(own.delivered).padStart(2)}/${own.quota} @${Math.round(own.tick / 10)}s open ${ownOpen ? Math.round(ownOpen / 10) + 's' : '-'}`.padEnd(29),
        `${all.filter((s) => s.over === 'win').length}/${all.length}`.padEnd(6),
        avg((s) => s.delivered).toFixed(1).padStart(5),
        (opens.length ? `${Math.round(opens.reduce((a, b) => a + b, 0) / opens.length / 10)}` : '-').padStart(4) + ` ${opens.length}/${all.length}`,
        `${Math.round(churn * 100)}%`.padStart(5),
        avg((s) => s.trace.newPiles).toFixed(0).padStart(5),
        `${pc(dig.search)}/${pc(dig.dig)}/${pc(dig.carry)}/${pc(dig.wait)}`.padEnd(31),
        `${Math.round(hWait * 100)}%`,
      ].join(' | '),
    );
  }
  console.log(lines.join('\n'));
  if (process.env.STUDY_OUT) writeFileSync(process.env.STUDY_OUT, lines.join('\n') + '\n');
}, 3_600_000);
