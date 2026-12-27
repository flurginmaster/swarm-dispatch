import { describe, expect, it } from 'vitest';
import { TPS } from './grid';
import { LEVELS, levelSeed } from './levels';
import { cycles, turns } from './cycles';
import { colonyStory, pinch, pinchStory, story } from './report';
import { applyConfig, createSim, debrief, player, population, runToEnd, step, withDefaults } from './sim';
import type { Growth, Level, MapBuilder, OreSupply, Sim } from './types';

/** A small open map for a colony that grows: base at the left, two deposits, and maybe buried ore. */
function colony(growth: Partial<Growth>, ore?: OreSupply, extra?: (g: MapBuilder) => void, roles: Level['roles'] = ['scout', 'hauler']): Level {
  const base = LEVELS[0].defaults;
  return {
    ...LEVELS[0],
    id: 'growth-test', time: 600, budget: 12, roles, quota: 0,
    experiment: { question: '', look: [] }, growth: true, ore, events: undefined,
    defaults: { ...base, comm: 'radio', crew: { scout: 2 }, growth: { cost: 4, upkeep: 0, life: 0, cap: 60, start: 0, regrow: 0, ...growth } },
    build(g) {
      g.setBase(5, 14);
      g.dep(20, 8, 1, 30);
      g.dep(24, 20, 1, 30);
      extra?.(g);
    },
  };
}
const make = (level: Level, seed = 1) => createSim(level, withDefaults(level), seed);
const run = (s: Sim, seconds: number) => {
  for (let k = 0; k < seconds * TPS && !s.over; k++) step(s);
  return s;
};

describe('a colony that grows', () => {
  it('pays for each birth from the store, one a tick, up to the cap', () => {
    const s = make(colony({ start: 12, cap: 11 }));
    const n = population(s);
    step(s);
    expect(population(s)).toBe(n + 1);
    expect(player(s).store).toBe(8);
    step(s);
    // The cap stops the next birth, with the store still able to pay for it.
    expect(population(s)).toBe(11);
    step(s);
    expect(population(s)).toBe(11);
    expect(player(s).born).toBe(2);
    expect(player(s).store).toBe(4);
  });

  it('breeds the crew mix: the type furthest below its share comes next', () => {
    const s = make(colony({ start: 400, cap: 54 }));
    run(s, 10);
    const scouts = s.agents.filter((a) => a.role === 'scout').length;
    const haulers = s.agents.filter((a) => a.role === 'hauler').length;
    // Radio takes 3 of the 12 slots: 2 scouts to 7 haulers.
    expect(scouts / (scouts + haulers)).toBeCloseTo(2 / 9, 1);
  });

  it('ages: every agent dies within its working life, and none is born without ore', () => {
    const s = make(colony({ life: 20, cost: 1000 }));
    const n = population(s);
    run(s, 26);
    expect(population(s)).toBe(0);
    expect(player(s).aged).toBe(n);
    // An experiment whose colony has died out is over.
    expect(s.over).toBe('done');
    expect(story(s)[0]).toMatch(/^The colony died out at \d+:\d\d with \d+ ore still in the deposits,/);
    for (const d of s.deposits) d.amt = 0;
    s.deposits[0].amt = 0.2;
    expect(story(s)[0]).toContain('with less than 1 ore still in the deposits');
  });

  it('gives newborns the base board picture, not a fresh survey of the field', () => {
    const newbornKnowsOre = (withBoard: boolean) => {
      const base = colony({ start: 12, cap: 60 });
      const level: Level = withBoard
        ? { ...base, surveyed: true, board: { reach: 18, cost: 3 }, defaults: { ...base.defaults, board: 'base' } }
        : { ...base, surveyed: true };
      const s = make(level);
      const d = s.deposits[0];
      expect(s.agents[0].known.has(d)).toBe(true);
      const oldIds = new Set(s.agents.map((a) => a.id));
      const f = player(s);
      if (withBoard) f.picture!.known.set(d, { has: true, t: 0, first: false, hop: 0 });
      f.store = f.cfg.growth!.cost;
      for (const a of s.agents) a.cd = 100_000;
      step(s);
      const newborn = s.agents.find((a) => !oldIds.has(a.id));
      expect(newborn).toBeDefined();
      return newborn!.known.has(d);
    };
    expect(newbornKnowsOre(false)).toBe(false);
    expect(newbornKnowsOre(true)).toBe(true);
  });

  it('does not recommend lowering the cap when ore remains or the cap is already minimal', () => {
    const advice = (cap: number, pops: number[], remaining: number) => {
      const s = make(colony({ cap }));
      const start = s.deposits.reduce((n, d) => n + d.amt, 0);
      for (const d of s.deposits) d.amt = remaining / s.deposits.length;
      s.trace.growth = pops.map((haulers, i) => ({
        pop: { hauler: haulers },
        store: 0,
        ground: i === pops.length - 1 ? remaining : start,
        buried: 0,
        regrown: 0,
        surfaced: 0,
        born: 0,
        aged: 0,
        starved: 0,
      }));
      return debrief(s).join(' ');
    };
    expect(advice(150, [10, 20, 40, 20, 10, 20, 40, 20, 10], 30)).not.toContain('Lower "Most agents"');
    expect(advice(150, [10, 5, 0], 30)).not.toContain('Try a lower "Most agents"');
    expect(advice(10, [10, 0], 0)).not.toContain('Try a lower "Most agents"');
  });

  it('starves: unpaid upkeep costs an agent for each birth it would have paid for', () => {
    const s = make(colony({ upkeep: 60, cost: 5 }));
    // 9 agents eat 9 ore a second; each 5 ore unpaid costs one.
    run(s, 2);
    expect(player(s).starved).toBeGreaterThanOrEqual(2);
    expect(player(s).starved).toBeLessThanOrEqual(5);
    expect(player(s).aged).toBe(0);
  });

  it('drops a dying hauler\'s load where it stands', () => {
    const s = make(colony({ life: 400 }));
    run(s, 40);
    const h = s.agents.find((a) => a.carry > 0)!;
    expect(h).toBeTruthy();
    h.dies = s.tick + 1;
    const [x, y] = [h.x, h.y];
    step(s);
    expect(s.agents.includes(h)).toBe(false);
    expect(s.deposits.some((d) => d.dropped && d.x === x && d.y === y && d.amt > 0)).toBe(true);
  });

  it('keeps its numbers when the crew mix changes mid-run: only births follow it', () => {
    const s = make(colony({ start: 0 }));
    run(s, 5);
    const n = population(s);
    applyConfig(s, { crew: { scout: 6 } });
    expect(population(s)).toBe(n);
  });

  it('leaves missions without growth untouched', () => {
    const s = runToEnd(createSim(LEVELS[0], withDefaults(LEVELS[0]), 3));
    expect(s.trace.growth).toEqual([]);
    expect(s.agents.every((a) => a.dies === Infinity)).toBe(true);
  });

  it('samples its stocks and flows for the report', () => {
    const s = make(colony({ start: 8, life: 300 }));
    run(s, 30);
    const last = s.trace.growth[s.trace.growth.length - 1];
    expect(Object.values(last.pop).reduce((a, b) => a + (b ?? 0), 0)).toBe(population(s));
    expect(last.ground).toBe(s.deposits.filter((d) => !d.dropped).reduce((a, d) => a + d.amt, 0));
    expect(last.born).toBe(player(s).born);
  });
});

describe('ore that comes back', () => {
  it('regrows in place, fastest half full, never past its size, and never from empty', () => {
    // No agents and none born (cap 0), with ore in store so the colony is not over.
    const s = make(colony({ regrow: 2, cap: 0, start: 100 }, { rule: 'regrow' }));
    // Nobody works the field: only the regrowth moves it.
    s.agents.length = 0;
    const [half, empty] = s.deposits;
    half.amt = 15;
    empty.amt = 0;
    for (let k = 0; k < 10 * TPS; k++) step(s);
    // About 2 × 15 × ½ = 15 a minute: 2 or 3 in ten seconds.
    expect(half.amt).toBeGreaterThanOrEqual(17);
    expect(half.amt).toBeLessThanOrEqual(18);
    expect(empty.amt).toBe(0);
    for (let k = 0; k < 600 * TPS && !s.over; k++) step(s);
    expect(half.amt).toBeLessThanOrEqual(30);
  });

  it('seeps back into a deposit mined out, where the world allows it', () => {
    const s = make(colony({ regrow: 1, cap: 0, start: 100 }, { rule: 'regrow', seep: 0.1 }));
    s.agents.length = 0;
    s.deposits[0].amt = 0;
    for (let k = 0; k < 60 * TPS; k++) step(s);
    expect(s.deposits[0].amt).toBeGreaterThan(0);
  });

  it('surfaces new deposits on open ground, now and then', () => {
    const s = make(colony({}, { rule: 'surface', every: [10, 20], amt: [10, 20] }));
    const n = s.deposits.length;
    run(s, 70);
    expect(s.deposits.length).toBeGreaterThan(n + 2);
    expect(s.surfaced).toBeGreaterThan(0);
  });

  it('buries new ore under rubble, where nobody knows of it until diggers clear it', () => {
    const lv = colony({}, { rule: 'buried', every: [10, 20], amt: [10, 20], units: 2 }, undefined, ['scout', 'hauler', 'digger']);
    const s = make(lv);
    run(s, 40);
    expect(s.buried.length).toBeGreaterThan(0);
    const b = s.buried[0];
    expect(b.cells.every((i) => s.rock[i] === 2)).toBe(true);
    expect(s.deposits.some((d) => d.x === b.spec.x && d.y === b.spec.y)).toBe(false);
    expect(s.agents.every((a) => ![...a.known.keys()].some((d) => d.x === b.spec.x && d.y === b.spec.y))).toBe(true);
  });

  // Beside base, where the diggers start, so they see the ore glint through the rubble at once.
  it('uncovers buried ore once diggers have cleared every cell over it', () => {
    const lv = colony({ life: 0 }, undefined, (g) => g.buried(9, 14, 1, 25, 1), ['scout', 'hauler', 'digger']);
    lv.defaults = { ...lv.defaults, crew: { scout: 0, digger: 6 }, drop: 'clear', comm: 'silent' };
    const s = make(lv);
    expect(s.buried.length).toBe(1);
    expect(s.deposits.length).toBe(2);
    run(s, 240);
    expect(s.buried.length).toBe(0);
    expect(s.deposits.some((d) => d.x === 9 && d.y === 14 && d.amt0 === 25)).toBe(true);
    expect(s.trace.moments.some((m) => m.kind === 'uncovered')).toBe(true);
  }, 30_000);
});

describe('booms and busts', () => {
  it('finds peaks and troughs only where the colony swings by a quarter of its last peak', () => {
    // Up to 40, down to 10, up to 36, down to 8: two booms. Small wobbles on the way are not turns.
    const p = [12, 20, 30, 40, 38, 39, 25, 10, 12, 11, 20, 36, 35, 20, 8, 9];
    const t = turns(p);
    expect(t.map((x) => [x.kind, x.v])).toEqual([['peak', 40], ['trough', 10], ['peak', 36]]);
    // A colony that climbs and holds, with wobbles under a quarter, has no turns at all.
    expect(turns([12, 30, 40, 36, 40, 35, 39, 40])).toEqual([]);
  });

  it('Boom and Bust, at its defaults, booms more than once on its own seed and says so', () => {
    const li = LEVELS.findIndex((l) => l.id === 'boom-and-bust');
    const s = runToEnd(createSim(LEVELS[li], withDefaults(LEVELS[li]), levelSeed(li)));
    const c = cycles(s);
    expect(c.shape).toBe('cycles');
    expect(c.booms).toBeGreaterThanOrEqual(2);
    expect(colonyStory(s)[0]).toMatch(/^The colony boomed \d+ times/);
  }, 60_000);

  it('Boom and Bust held to 40 agents stays steady at its limit', () => {
    const li = LEVELS.findIndex((l) => l.id === 'boom-and-bust');
    const level = LEVELS[li];
    const s = runToEnd(createSim(level, withDefaults(level, { growth: { ...level.defaults.growth!, cap: 40 } }), levelSeed(li)));
    expect(cycles(s).shape).toBe('steady');
    expect(colonyStory(s)[0]).toBe('The colony grew to its limit of 40 agents and held there.');
  }, 60_000);
});

describe('a pinch', () => {
  const sized = (sizes: number[]) => {
    const s = make(colony({ start: 8 }));
    s.trace.growth = sizes.map((n) => ({ ...s.trace.growth[0], pop: { hauler: n } }));
    return s;
  };
  it('is the colony at a fifth or less of the most it had been, from 30 or more, if it lived on', () => {
    expect(pinch(sized([20, 200, 120, 11, 40, 90]))).toMatchObject({ from: 200, fromK: 1, low: 11, lowK: 3, end: 90 });
    expect(pinchStory(sized([20, 200, 120, 11, 40, 90]))).toMatch(/fell to 11 .* 6% of what it had been, and grew back to 90 by the end/);
    // Not deep enough, too small to start with, or the colony died out: no pinch.
    expect(pinch(sized([20, 200, 120, 41, 90]))).toBeNull();
    expect(pinch(sized([5, 25, 3, 20]))).toBeNull();
    expect(pinch(sized([20, 200, 10, 0]))).toBeNull();
  });
  it('takes the deepest one, against the most the colony had been before it', () => {
    expect(pinch(sized([100, 15, 300, 30, 50]))).toMatchObject({ from: 300, low: 30, end: 50 });
    expect(pinch(sized([100, 5, 300, 50, 50]))).toMatchObject({ from: 100, low: 5 });
  });
});
