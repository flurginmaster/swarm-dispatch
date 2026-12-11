import { writeFileSync } from 'node:fs';
import { test } from 'vitest';
import { LEVELS, levelSeed } from '../src/sim/levels';
import { createSim, step, withDefaults, player } from '../src/sim/sim';
import { TPS } from '../src/sim/grid';

/** How open the short way is in each 240 s window of a long run, with and without diggers. */
test('horizon', () => {
  const li = LEVELS.findIndex((l) => l.id === 'shifting-ground');
  const base = LEVELS[li];
  const K = Number(process.env.K ?? 4);
  const level = { ...base, time: base.time * K };
  const win = base.time * TPS;
  const seeds = [levelSeed(li), ...Array.from({ length: 20 }, (_, i) => 1000 + i * 37)];
  const rows: string[] = [];
  const configs: [number, number, string?][] = JSON.parse(process.env.CFGS ?? '[[0,4],[4,4]]');
  for (const [diggers, collapse, drop = 'heap'] of configs) {
    const sums = Array(K).fill(0);
    const ends = Array(K).fill(0);
    for (const seed of seeds) {
      const s = createSim(level, withDefaults(level, { ...level.defaults, collapse, drop: drop as 'heap', crew: { ...level.defaults.crew, digger: diggers } }), seed);
      const open: number[] = Array(K).fill(0);
      const n: number[] = Array(K).fill(0);
      let lastOpen = true;
      const endOpen: boolean[] = [];
      while (!s.over) {
        step(s);
        const r = s.trace.route;
        if (s.tick % 10 === 0 && r.length) {
          const w = Math.min(K - 1, Math.floor((s.tick - 1) / win));
          lastOpen = r[r.length - 1] <= level.route!.open;
          open[w] += lastOpen ? 1 : 0;
          n[w]++;
        }
        if (s.tick % win === 0) endOpen.push(lastOpen);
      }
      const line = open.map((v, w) => Math.round((100 * v) / n[w]));
      line.forEach((v, w) => (sums[w] += v));
      endOpen.forEach((v, w) => (ends[w] += v ? 1 : 0));
      if (process.env.VERBOSE || seed === seeds[0]) rows.push(`diggers ${diggers} seed ${seed}${seed === seeds[0] ? ' (own)' : ''}: ${line.join(' / ')}  fell ${s.trace.fell} ore ${player(s).delivered}`);
    }
    rows.push(`${drop} diggers ${diggers} collapse ${collapse} mean open per window: ${sums.map((v) => Math.round(v / seeds.length)).join(' / ')}; open at window end: ${ends.join(' / ')} of ${seeds.length}`);
  }
  writeFileSync(process.env.OUT ?? 'horizon.txt', rows.join('\n'));
});
