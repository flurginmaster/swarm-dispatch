import { describe, expect, it } from 'vitest';
import { TPS } from './grid';
import { LEVELS } from './levels';
import { createSim, GENE, player, population, step, withDefaults } from './sim';
import type { Evolve, Growth, Level, MapBuilder, Sim } from './types';

const EVOLVE: Evolve = { mutation: 0, fade: 0, fadeFor: 60 };

/** A small open map for a colony that grows, and evolves when `evolve` is given: base at the left, two deposits. */
function colony(growth: Partial<Growth>, evolve?: Partial<Evolve>, extra?: (g: MapBuilder) => void, fadeTo?: number): Level {
  const base = LEVELS[0].defaults;
  return {
    ...LEVELS[0],
    id: 'evolution-test', time: 600, budget: 12, roles: ['scout', 'hauler'], quota: 0,
    experiment: { question: '', look: [] }, growth: true, events: undefined,
    ore: { rule: 'regrow', fadeTo },
    defaults: {
      ...base, comm: 'radio', crew: { scout: 2 },
      growth: { cost: 4, upkeep: 0, life: 0, cap: 40, start: 0, regrow: 0, ...growth },
      ...(evolve ? { evolve: { ...EVOLVE, ...evolve } } : {}),
    },
    build(g) {
      g.setBase(5, 14);
      g.dep(20, 8, 1, 60);
      g.dep(24, 20, 1, 60);
      extra?.(g);
    },
  };
}
const make = (level: Level, seed = 1) => createSim(level, withDefaults(level), seed);
const run = (s: Sim, seconds: number, each?: (s: Sim) => void) => {
  for (let k = 0; k < seconds * TPS && !s.over; k++) {
    step(s);
    each?.(s);
  }
  return s;
};
const workers = (s: Sim) => s.agents.filter((a) => !a.fleet && a.role !== 'beacon');
const haulers = (s: Sim) => workers(s).filter((a) => a.role === 'hauler');
/** The next birth's type, with the latest ore home all brought by haulers of type `gene`. */
function nextBorn(evolve: Partial<Evolve>, gene: number) {
  const s = make(colony({ start: 4, cap: 40 }, evolve));
  player(s).recent = [{ gene, amt: GENE.recent }];
  const before = new Set(s.agents.map((a) => a.id));
  step(s);
  return s.agents.find((a) => !before.has(a.id))!;
}

describe('a colony that evolves', () => {
  it('is off unless the fleet sets it: no types, nothing kept of the ore home', () => {
    const s = run(make(colony({ start: 8 })), 60);
    expect(workers(s).every((a) => a.gene === null)).toBe(true);
    expect(player(s).recent).toEqual([]);
    expect(s.trace.growth.every((g) => g.genes === undefined)).toBe(true);
  });

  it('deals the starting crew\'s types out in turn, and gives a hauler the pace and capacity of its type', () => {
    const s = make(colony({}, {}));
    const count = new Array(GENE.types).fill(0);
    for (const a of haulers(s)) count[a.gene!]++;
    expect(Math.max(...count) - Math.min(...count)).toBeLessThanOrEqual(1);
    for (const a of haulers(s)) {
      const t = a.gene! / (GENE.types - 1);
      expect(a.cap).toBeCloseTo(GENE.light.cap + t * (GENE.heavy.cap - GENE.light.cap));
      expect(a.pace).toBeCloseTo(GENE.light.pace + t * (GENE.heavy.pace - GENE.light.pace));
    }
  });

  it('loads a hauler with what its type carries, so heavy haulers bring more than one unit', () => {
    const s = make(colony({}, {}));
    let most = 0;
    run(s, 120, () => {
      for (const a of haulers(s)) {
        expect(a.carry).toBeLessThanOrEqual(Math.ceil(a.cap));
        most = Math.max(most, a.carry);
      }
    });
    expect(most).toBe(GENE.heavy.cap);
  });

  it('gives a newborn the type of a hauler whose ore came home lately', () => {
    for (let gene = 0; gene < GENE.types; gene++) expect(nextBorn({}, gene).gene).toBe(gene);
  });

  it('with mutation, makes a newborn one type lighter or heavier, and from either end the only type next to it', () => {
    expect(nextBorn({ mutation: 1 }, 0).gene).toBe(1);
    expect(nextBorn({ mutation: 1 }, GENE.types - 1).gene).toBe(GENE.types - 2);
    expect([0, 2]).toContain(nextBorn({ mutation: 1 }, 1).gene);
  });

  it('counts ore home by type, and keeps only the latest as possible parents', () => {
    const s = run(make(colony({}, { mutation: 0.1 })), 240);
    const f = player(s);
    expect(f.born).toBeGreaterThan(5);
    expect(f.oreBy.reduce((n, k) => n + k, 0)).toBe(f.delivered);
    const kept = f.recent.reduce((n, p) => n + p.amt, 0);
    expect(kept).toBeGreaterThanOrEqual(GENE.recent);
    expect(kept - f.recent[0].amt).toBeLessThan(GENE.recent);
  });

  it('slows the regrowth of ore that fades on the colony\'s schedule, and never when the schedule is off', () => {
    // A deposit walled off where nobody can reach it, emptied at the start, regrowing `per` a minute.
    const walled = (g: MapBuilder) => {
      g.rect(36, 6, 44, 6);
      g.rect(36, 14, 44, 14);
      g.rect(36, 6, 36, 14);
      g.rect(44, 6, 44, 14);
      g.dep(40, 10, 0, 100, { per: 30, fades: true });
    };
    const regrowth = (evolve: Partial<Evolve>) => {
      const s = make(colony({ cap: 0 }, evolve, walled, 0.1));
      const d = s.deposits.find((d) => d.per)!;
      d.amt = 0;
      const each: number[] = [];
      for (let m = 0; m < 3; m++) {
        const was = d.amt;
        run(s, 60);
        each.push(d.amt - was);
      }
      return each;
    };
    // Slowing from 60 s, to a tenth by 120 s: whole regrowth, then an average of about half, then a tenth.
    const fading = regrowth({ fade: 60, fadeFor: 60 });
    expect(fading[0]).toBeGreaterThanOrEqual(29);
    expect(fading[1]).toBeGreaterThanOrEqual(15);
    expect(fading[1]).toBeLessThanOrEqual(18);
    expect(fading[2]).toBeGreaterThanOrEqual(2);
    expect(fading[2]).toBeLessThanOrEqual(4);
    expect(regrowth({ fade: 0 }).every((n) => n >= 29 && n <= 31)).toBe(true);
  });

  it('samples the colony\'s haulers and the ore they brought home by type, for the report', () => {
    const s = run(make(colony({}, { mutation: 0.05 })), 60);
    const last = s.trace.growth[s.trace.growth.length - 1];
    expect(last.genes).toHaveLength(GENE.types);
    expect(last.genes!.reduce((n, k) => n + k, 0)).toBe(last.pop.hauler ?? 0);
    expect(last.oreBy).toHaveLength(GENE.types);
    expect(population(s)).toBeGreaterThan(0);
  });
});
