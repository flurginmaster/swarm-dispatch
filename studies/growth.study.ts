import { writeFileSync } from 'node:fs';
import { test } from 'vitest';
import { TPS } from '../src/sim/grid';
import { TRACE_EVERY, createSim, runToEnd, withDefaults } from '../src/sim/sim';
import type { Growth, Level, OreSupply, Settings, Sim } from '../src/sim/types';

/**
 * A colony that grows and dies (docs/growth.md). For each set of birth, death and ore rules, over many seeds:
 * how big the colony got and when, how small it fell after its peak, where it ended, how much ore was left in
 * the ground, and which shape the run took. Writes its table to STUDY_OUT (or prints it).
 *
 * Shapes, from the population series after the first minute:
 * - extinct: nobody left.
 * - collapse: ended below a third of its peak, with the ore it lived on gone.
 * - oscillate: fell at least a quarter below its peak, then climbed back at least a quarter.
 * - steady: none of these; grew to a level and stayed near it.
 */
const N = Number(process.env.SEEDS ?? 40);
const seeds = Array.from({ length: N }, (_, k) => 1000 + k * 7919);

/** A medium open map with a few rocks and six deposits, base at the left. The study's own field, not a mission's. */
function field(g: Parameters<Level['build']>[0]) {
  g.setBase(5, 21);
  for (const [x, y, r] of [[20, 10, 2], [24, 30, 3], [36, 18, 2], [46, 8, 2], [50, 32, 3], [58, 20, 2]]) g.blob(x, y, r);
  for (const [x, y] of [[16, 20], [28, 8], [30, 32], [42, 26], [52, 14], [60, 30]]) g.dep(x, y, 1, Number(process.env.K ?? 60));
}

/** Two of the six deposits buried, and more ore that surfaces under rubble. */
function buriedField(g: Parameters<Level['build']>[0]) {
  g.setBase(5, 21);
  for (const [x, y, r] of [[20, 10, 2], [24, 30, 3], [36, 18, 2], [46, 8, 2], [50, 32, 3], [58, 20, 2]]) g.blob(x, y, r);
  for (const [x, y] of [[16, 20], [28, 8], [30, 32], [42, 26]]) g.dep(x, y, 1, Number(process.env.K ?? 60));
  for (const [x, y] of [[52, 14], [60, 30]]) g.buried(x, y, 1, 40, 6);
}

const GROW: Growth = { cost: 3, upkeep: 0.4, life: 300, cap: 80, start: 20, regrow: 1, ...JSON.parse(process.env.G ?? '{}') };
const BASE: Settings = {
  comm: 'radio', crew: { scout: 2 }, curiosity: 0.1, memory: 60, policy: 2, range: 10, hops: 1, spacing: 10, pileLimit: 40,
  collapse: 0, avoidPaths: true, drop: 'clear', threshold: 40, spread: 0.5, gap: 0.5, board: 'none', rival: 'passive',
  contest: 'share', prior: 'none', aggression: 'passive', pick: 'spread', growth: GROW,
};

function level(ore: OreSupply, roles: Level['roles'] = ['scout', 'hauler'], build = field): Level {
  return {
    id: 'growth-study', name: 'Growth study', concept: '', goal: '', brief: '',
    complexity: { rank: 4, profile: {} as Level['complexity']['profile'] },
    quota: 0, time: Number(process.env.TIME ?? 900), budget: 12, size: 'medium', roles,
    experiment: { question: '', look: [] }, growth: true, ore,
    defaults: BASE, build,
  } as Level;
}

const pops = (s: Sim) => s.trace.growth.map((g) => Object.values(g.pop).reduce((a, b) => a + (b ?? 0), 0));

function shape(s: Sim): 'extinct' | 'collapse' | 'oscillate' | 'steady' {
  const p = pops(s).slice((60 * TPS) / TRACE_EVERY);
  const end = p[p.length - 1] ?? 0;
  if (!end) return 'extinct';
  const peak = Math.max(...p);
  const g = s.trace.growth;
  if (end < peak / 3 && g[g.length - 1].ground < g[0].ground / 4) return 'collapse';
  // A fall of a quarter from a running peak, then a climb of a quarter from the low after it.
  let hi = 0, lo = Infinity, fell = false;
  for (const v of p) {
    if (!fell) {
      hi = Math.max(hi, v);
      if (v <= hi * 0.75 && hi >= 6) [fell, lo] = [true, v];
    } else {
      lo = Math.min(lo, v);
      if (v >= lo * 1.25 + 2) return 'oscillate';
    }
  }
  return end < peak / 3 ? 'collapse' : 'steady';
}

function row(label: string, ore: OreSupply, patch: Partial<Growth>, roles?: Level['roles'], build?: typeof field, crew = BASE.crew) {
  const lv = level(ore, roles, build);
  const count = { extinct: 0, collapse: 0, oscillate: 0, steady: 0 };
  let peak = 0, peakT = 0, end = 0, ground = 0, born = 0, starved = 0, dug = 0;
  for (const seed of seeds) {
    const s = runToEnd(createSim(lv, withDefaults(lv, { crew, growth: { ...GROW, ...patch } }), seed));
    const p = pops(s);
    const m = Math.max(...p);
    peak += m;
    peakT += (p.indexOf(m) * TRACE_EVERY) / TPS;
    end += p[p.length - 1];
    const g = s.trace.growth[s.trace.growth.length - 1];
    ground += g.ground;
    born += g.born;
    starved += g.starved;
    dug += s.trace.moments.filter((m) => m.kind === 'uncovered').length;
    count[shape(s)]++;
  }
  const f = (v: number) => (v / N).toFixed(1);
  return `| ${label} | ${f(peak)} | ${f(peakT)} | ${f(end)} | ${f(ground)} | ${f(born)} | ${f(starved)} | ${count.steady} | ${count.oscillate} | ${count.collapse} | ${count.extinct} | ${f(dug)} |`;
}

test('growth: shapes of a colony that grows and dies', () => {
  const regrow: OreSupply = { rule: 'regrow', work: Number(process.env.W ?? 2), seep: Number(process.env.SEEP ?? 0.03) };
  const surface: OreSupply = { rule: 'surface', every: [20, 40], amt: [20, 40] };
  const buried: OreSupply = { rule: 'buried', every: [20, 40], amt: [20, 40], units: 6 };
  const lines = [
    `Seeds: ${N}, run ${level(regrow).time} s. Start: 12 agents, ${GROW.start} ore in store.`,
    '',
    '| Rules | Peak | Peak at (s) | End | Ore left | Born | Starved | Steady | Oscillate | Collapse | Extinct | Uncovered |',
    '|---|---|---|---|---|---|---|---|---|---|---|---|',
    row(`regrow, defaults ${JSON.stringify(GROW)}`, regrow, {}),
    row('regrow, thin deposits no slower, no seep', { rule: 'regrow' }, {}),
    row('regrow, no seep: a mined-out deposit stays empty', { ...regrow, seep: 0 }, {}),
    row('regrow, slow regrowth 0.3', regrow, { regrow: 0.3 }),
    row('regrow, fast regrowth 2', regrow, { regrow: 2 }),
    row('regrow, cheap births 2', regrow, { cost: 2 }),
    row('regrow, dear births 8', regrow, { cost: 8 }),
    row('regrow, light upkeep 0.25', regrow, { upkeep: 0.25 }),
    row('regrow, heavy upkeep 1', regrow, { upkeep: 1 }),
    row('regrow, long life 600', regrow, { life: 600 }),
    row('regrow, cap 20', regrow, { cap: 20 }),
    row('surface', surface, {}),
    row('buried, with 4 diggers', buried, {}, ['scout', 'hauler', 'digger'], buriedField, { scout: 2, digger: 4 }),
  ];
  const out = lines.join('\n');
  if (process.env.STUDY_OUT) writeFileSync(process.env.STUDY_OUT, out + '\n');
  else console.log(out);
});
