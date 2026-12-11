import { test } from 'vitest';
import { TPS } from '../src/sim/grid';
import { LEVELS, levelSeed } from '../src/sim/levels';
import { TASK, TRACE_EVERY, createSim, routeOpen, runToEnd, withDefaults, player } from '../src/sim/sim';
import type { Settings, Sim } from '../src/sim/types';

/**
 * All Hands: workers that switch between hauling and digging. For each setting, over many seeds:
 * ore home, how much of the run the road was open, task switches per worker, how many dug at the
 * peak after each rockfall (overshoot), and how long the road took to reopen (settling).
 * See docs/task-switching.md.
 */
const i = LEVELS.findIndex((l) => l.id === 'all-hands');
const level = LEVELS[i];
const N = Number(process.env.SEEDS ?? 12);
const seeds = [levelSeed(i), ...Array.from({ length: N - 1 }, (_, k) => 2000 + k * 53)];

const digging = (s: Sim, k: number) => {
  const d = s.trace.diggerSeries[k];
  return d ? d.search + d.dig + d.carry + d.wait : 0;
};

function measure(s: Sim) {
  const open = level.route!.open;
  // Each run draws its own rockfalls.
  const falls = s.falls;
  let peak = 0, reopen = 0, baseline = 0;
  for (const f of falls) {
    const k0 = Math.ceil(f.t / TRACE_EVERY);
    const win = (90 * TPS) / TRACE_EVERY;
    let p = 0;
    for (let k = k0; k < k0 + win && k < s.trace.diggerSeries.length; k++) p = Math.max(p, digging(s, k));
    peak += p;
    let r = s.trace.route.length - k0;
    for (let k = k0 + 1; k < s.trace.route.length; k++) if (s.trace.route[k] <= open) { r = k - k0; break; }
    reopen += (r * TRACE_EVERY) / TPS;
  }
  // Digging in quiet times: the last 20 s before each later fall.
  for (const f of falls.slice(1)) {
    const k1 = Math.floor(f.t / TRACE_EVERY);
    let n = 0;
    for (let k = k1 - 20; k < k1; k++) n += digging(s, k);
    baseline += n / 20;
  }
  const workers = s.agents.filter((a) => a.worker).length;
  return {
    ore: player(s).delivered, open: routeOpen(s), sw: s.trace.switches / workers,
    peak: peak / falls.length, reopen: reopen / falls.length, quiet: baseline / Math.max(1, falls.length - 1),
  };
}

function row(label: string, patch: Partial<Settings>) {
  const acc = { ore: 0, open: 0, sw: 0, peak: 0, reopen: 0, quiet: 0 };
  const ores: number[] = [];
  for (const seed of seeds) {
    const s = runToEnd(createSim(level, withDefaults(level, { ...level.defaults, ...patch }), seed));
    const m = measure(s);
    ores.push(m.ore);
    for (const k of Object.keys(acc) as (keyof typeof acc)[]) acc[k] += m[k];
  }
  const n = seeds.length;
  const mean = acc.ore / n;
  const sd = Math.sqrt(ores.reduce((a, v) => a + (v - mean) ** 2, 0) / n);
  const q = Number(process.env.QUOTA ?? level.quota);
  const made = ores.filter((v) => v >= q).length;
  return `${label.padEnd(28)} ore ${mean.toFixed(0).padStart(4)} ±${sd.toFixed(0).padStart(3)} (${made}/${n} reach ${q})  open ${Math.round((100 * acc.open) / n)}%  switches/worker ${(acc.sw / n).toFixed(1).padStart(5)}  peak digging ${(acc.peak / n).toFixed(1).padStart(4)}  quiet digging ${(acc.quiet / n).toFixed(1).padStart(4)}  reopen ${(acc.reopen / n).toFixed(0).padStart(3)} s`;
}

test('switching', () => {
  if (process.env.RATE) TASK.rate = Number(process.env.RATE);
  const rows: string[] = [];
  const grid = (process.env.GRID ?? 'spread').split(',');
  if (grid.includes('fair')) {
    // Radio costs 3 slots. The same 15 workers, judging for themselves, separate the call from the head count.
    rows.push(row('radio, 15 workers', { comm: 'radio' }));
    const budget = level.budget;
    level.budget = budget - 3;
    rows.push(row('silent, 15 workers', { comm: 'silent' }));
    level.budget = budget;
  }
  if (grid.includes('spread'))
    for (const spread of [0, 0.25, 0.5, 0.8]) rows.push(row(`spread ${spread}`, { spread }));
  if (grid.includes('radio'))
    for (const threshold of (process.env.THRESHOLDS ?? '40,80').split(',').map(Number))
      for (const spread of [0, 0.5, 0.8])
        for (const comm of ['silent', 'radio'] as const)
          rows.push(row(`${comm} t${threshold} spread ${spread}`, { threshold, spread, comm }));
  if (grid.includes('both'))
    for (const threshold of [40, 80, 120])
      for (const spread of [0, 0.5, 0.8]) rows.push(row(`threshold ${threshold} spread ${spread}`, { threshold, spread }));
  if (grid.includes('gap'))
    for (const gap of [0, 0.25, 0.5, 0.8]) rows.push(row(`gap ${gap}`, { gap }));
  if (grid.includes('threshold'))
    for (const threshold of [10, 20, 40, 80, 160]) rows.push(row(`threshold ${threshold}`, { threshold }));
  console.log(rows.join('\n'));
}, 1_200_000);
