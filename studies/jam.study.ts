import { writeFileSync } from 'node:fs';
import { test } from 'vitest';
import { LEVELS, levelSeed } from '../src/sim/levels';
import { createSim, step, withDefaults, player } from '../src/sim/sim';
import { TPS } from '../src/sim/grid';

/**
 * Jams of haulers: three or more each blocked for 8+ turns at once. Counts them and their seconds,
 * and prints what the haulers in the first DUMP jams (default 2) that last 5 s were doing.
 * LEVEL (default sandbox), N seeds (default 10, the mission's own first), PATCH as JSON settings,
 * OUT the file to write (default jam.txt). Sandbox with PATCH='{"comm":"radio"}' jammed before
 * right of way let equals pass each other.
 */
test('jam', () => {
  const li = LEVELS.findIndex((l) => l.id === (process.env.LEVEL ?? 'sandbox'));
  const level = LEVELS[li];
  const N = Number(process.env.N ?? 10);
  const seeds = [levelSeed(li), ...Array.from({ length: N - 1 }, (_, i) => 1000 + i * 37)];
  const patch = JSON.parse(process.env.PATCH ?? '{}');
  const rows: string[] = [];
  let jams = 0, jamTicks = 0, ore = 0, dumped = 0;
  for (const seed of seeds) {
    const s = createSim(level, withDefaults(level, { ...level.defaults, ...patch }), seed);
    let inJam = 0;
    while (!s.over) {
      step(s);
      // A jam: three or more haulers each blocked for at least 5 s.
      const stuck = s.agents.filter((a) => a.role === 'hauler' && a.blocked >= 8);
      if (stuck.length >= 3) {
        inJam++;
        jamTicks++;
        if (inJam === 1) jams++;
        if (inJam === 5 * TPS && dumped < Number(process.env.DUMP ?? 2)) {
          dumped++;
          rows.push(`seed ${seed} tick ${s.tick}:`);
          for (const a of stuck) {
            const near = s.agents.filter((b) => b !== a && Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y)) <= 1);
            rows.push(`  #${a.id} (${a.x},${a.y}) st=${a.state} carry=${a.carry} lead=${a.lead} onTrail=${a.onTrail} tgt=${a.target ? `${a.target.x},${a.target.y}` : '-'} head=${a.heading} blocked=${a.blocked} near=${near.map((b) => `${b.role[0]}#${b.id}@${b.x},${b.y}`).join(' ')}`);
          }
        }
      } else inJam = 0;
    }
    ore += player(s).delivered;
  }
  rows.unshift(`${level.id} ${JSON.stringify(patch)}: jams ${jams}, jam seconds ${(jamTicks / TPS).toFixed(0)}, ore ${(ore / seeds.length).toFixed(1)} over ${seeds.length} seeds`);
  writeFileSync(process.env.OUT ?? 'jam.txt', rows.join('\n') + '\n');
}, 600_000);
