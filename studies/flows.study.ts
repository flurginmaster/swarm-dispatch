import { test } from 'vitest';
import { LEVELS, levelSeed } from '../src/sim/levels';
import { createSim, routeOpen, runToEnd, withDefaults } from '../src/sim/sim';
import { faultFlows } from '../src/sim/report';

/**
 * Shifting Ground as a stock and flows: the crew's clearing capacity (`faultFlows`, the run report's
 * "Crew's clearing capacity") against the average rate of collapse, across crews and cave-in rates,
 * and how the ratio lines up with the road staying open. See docs/digger-balance.md.
 */
test('flows', () => {
  const i = LEVELS.findIndex((l) => l.id === 'shifting-ground');
  const level = LEVELS[i];
  const seeds = [levelSeed(i), ...Array.from({ length: 11 }, (_, k) => 1000 + k * 37)];
  const rows: string[] = [];
  for (const [diggers, collapse] of [[2, 3], [4, 3], [6, 3], [8, 3], [6, 4], [6, 6], [10, 4]]) {
    let cap = 0, capN = 0, inflow = 0, ratio = 0, end = 0, empty = 0;
    for (const seed of seeds) {
      const s = runToEnd(createSim(level, withDefaults(level, { ...level.defaults, collapse, crew: { ...level.defaults.crew, digger: diggers } }), seed));
      const f = faultFlows(s);
      if (f.capacity) { cap += f.capacity; ratio += f.ratio; capN++; }
      inflow += f.meanIn;
      end += routeOpen(s, 1 / 3);
      empty += f.emptyShare;
    }
    const n = seeds.length;
    rows.push(`${diggers} diggers, ${collapse}/min: capacity ${(cap / (capN || 1)).toFixed(0)}/min (${capN}/${n} runs), inflow ${(inflow / n).toFixed(0)}/min, ratio ${(ratio / (capN || 1)).toFixed(2)}, empty ${Math.round((100 * empty) / n)}%, road open last third ${Math.round((100 * end) / n)}%`);
  }
  console.log(rows.join('\n'));
}, 600_000);
