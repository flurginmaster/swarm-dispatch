import { appendFileSync } from 'node:fs';
import { test } from 'vitest';
import { TPS } from '../src/sim/grid';
import { LEVELS } from '../src/sim/levels';
import { createSim, step, withDefaults, population } from '../src/sim/sim';

/**
 * Relocation (docs/relocation.md): one run per seed and setting, judged on the colony's survival over time, one JSON
 * line each, appended to OUT. Env: SEEDS (e.g. 1,2,3), PATCH (settings JSON), LABEL, RELOC (Relocate params JSON).
 */
test('relocation seeds', () => {
  const li = LEVELS.findIndex((l) => l.id === (process.env.LEVEL ?? 'relocation'));
  if (process.env.RELOC) Object.assign(LEVELS[li].relocate!, JSON.parse(process.env.RELOC));
  const level = LEVELS[li];
  const seeds = (process.env.SEEDS ?? '1').split(',').map(Number);
  const patch = JSON.parse(process.env.PATCH ?? '{}');
  const label = process.env.LABEL ?? JSON.stringify(patch);
  for (const seed of seeds) {
    const s = createSim(level, withDefaults(level, { ...level.defaults, ...patch }), seed);
    let peak = 0, low = Infinity, lowAfter5 = Infinity, thin = 0, ticks = 0;
    const pops: number[] = [];
    // First minute any scout finished sampling each site, and the first a hauler grew willing (and for which site).
    const found: (number | null)[] = level.relocate!.sites.map(() => null);
    let willAt: number | null = null, willFor: number | null = null;
    while (!s.over) {
      step(s);
      ticks++;
      if (ticks % TPS) continue;
      const min = +(s.tick / TPS / 60).toFixed(1);
      for (const a of s.agents) {
        if (!a.nest) continue;
        if (a.role === 'scout') a.nest.at.forEach((t, k) => { if (k && found[k] === null && t > 0) found[k] = min; });
        else if (willAt === null && a.nest.willing >= 0) { willAt = min; willFor = a.nest.willing; }
      }
      const p = population(s);
      peak = Math.max(peak, p);
      low = Math.min(low, p);
      if (s.tick >= 5 * 60 * TPS) lowAfter5 = Math.min(lowAfter5, p);
      if (p < 30) thin++;
      if (s.tick % (60 * TPS) === 0) pops.push(p);
    }
    const m = s.trace.moves;
    const stays = [m[0]?.t ?? s.tick, ...m.slice(1).map((x, i) => x.t - m[i].t), s.tick - (m[m.length - 1]?.t ?? 0)].map((t) => t / TPS / 60);
    const quick = m.slice(1).filter((x, i) => x.t - m[i].t < 60 * TPS).length;
    appendFileSync(process.env.OUT ?? '../seeds.jsonl', JSON.stringify({
      label, seed, end: +(s.tick / TPS / 60).toFixed(1), alive: population(s) > 0, endPop: population(s), peak,
      lowAfter5: lowAfter5 === Infinity ? null : lowAfter5, thinMin: +(thin / 60).toFixed(1), moves: m.length, quick,
      first: m[0] ? +(m[0].t / TPS / 60).toFixed(1) : null, longestStay: +Math.max(...stays).toFixed(1),
      splits: m.filter((x) => x.split).length, firstTo: m[0]?.to ?? null, firstAt: m[0] ? +(m[0].t / TPS / 60).toFixed(1) : null, names: level.relocate!.sites.map((x) => x.name), sites: m.map((x) => x.to).join(''), found, willAt, willFor, pops,
    }) + '\n');
  }
}, 3600000);
