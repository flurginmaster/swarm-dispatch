import { test } from 'vitest';
import { writeFileSync } from 'fs';
import { LEVELS, levelSeed } from '../src/sim/levels';
import { createSim, runToEnd, withDefaults, player } from '../src/sim/sim';
import type { Settings, Sim } from '../src/sim/types';

/**
 * Common Picture: how each way of sharing news does, over many seeds. Ore delivered and wins for
 * every pairing of board link and comm, and how stale the board's picture ran. Run with
 * `npx vitest run --config studies/vitest.config.ts studies/picture.study.ts`. SEEDS sets the number of seeds.
 */
test('common picture', () => {
  const li = LEVELS.findIndex((l) => l.id === 'common-picture');
  const level = { ...LEVELS[li], quota: Number(process.env.QUOTA ?? 0) || LEVELS[li].quota };
  const n = Number(process.env.SEEDS ?? 30);
  const seeds = Array.from({ length: n }, (_, k) => 1000 + k * 7919);
  const extra = process.env.PATCH ? (JSON.parse(process.env.PATCH) as Partial<Settings>) : {};
  const run = (patch: Partial<Settings>, seed: number): Sim => {
    const d = level.defaults;
    const p = { ...extra, ...patch };
    return runToEnd(createSim(level, withDefaults(level, { ...d, ...p, crew: { ...d.crew, ...p.crew } }), seed));
  };
  const rows: [string, Partial<Settings>][] = [
    ['no board, silent', { board: 'none', comm: 'silent' }],
    ['no board, radio', { board: 'none', comm: 'radio' }],
    ['board at base, silent', { board: 'base', comm: 'silent' }],
    ['board at base, radio', { board: 'base', comm: 'radio' }],
    ['live link, silent', { board: 'live', comm: 'silent' }],
  ];
  const lines: string[] = [`quota ${run({}, 1).quota}`];
  for (const [label, patch] of rows) {
    const rs = seeds.map((seed) => run(patch, seed));
    const wins = rs.filter((s) => s.over === 'win').length;
    const ore = rs.reduce((a, s) => a + player(s).delivered, 0) / rs.length;
    const stale = rs.reduce((a, s) => { const p = player(s).picture; return a + (p?.syncs ? p.staleness / p.syncs / 10 : 0); }, 0) / rs.length;
    const own = run(patch, levelSeed(li));
    const wt = rs.filter((s) => s.over === 'win').reduce((a, s) => a + s.tick, 0) / Math.max(1, wins) / 10;
    lines.push(`${label}: wins ${wins}/${n}, win at ${wt.toFixed(0)} s, ore ${ore.toFixed(1)}, picture age ${stale.toFixed(1)} s | own seed ${own.over} ${player(own).delivered}`);
  }
  console.log('\n' + lines.join('\n'));
  if (process.env.STUDY_OUT) writeFileSync(process.env.STUDY_OUT, lines.join('\n') + '\n');
}, 600_000);
