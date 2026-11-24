import { describe, expect, it } from 'vitest';
import { LEVELS, levelSeed } from './levels';
import { MAP_SIZES } from './grid';
import { ROLES } from './roles';
import { applyConfig, createSim, debrief, decayOf, runToEnd, starsFor, step } from './sim';
import type { Config } from './types';

function play(levelIndex: number, overrides: Partial<Config> = {}, seed = levelSeed(levelIndex)) {
  const level = LEVELS[levelIndex];
  const d = { ...level.defaults, ...overrides };
  return runToEnd(createSim(level, { ...d, decay: decayOf(d.memory) }, seed));
}

describe('simulation', () => {
  it('is deterministic for a given seed', () => {
    const a = play(1);
    const b = play(1);
    expect([a.tick, a.delivered, a.seenCount]).toEqual([b.tick, b.delivered, b.seenCount]);
  });

  it('keeps the fleet inside the budget, and radio costs 3 slots', () => {
    const level = LEVELS[0];
    const s = createSim(level, { ...level.defaults, comm: 'radio', crew: { scout: 2 }, decay: decayOf(60) }, 1);
    expect(s.agents.length).toBe(level.budget - 3);
    expect(s.agents.filter((a) => a.role === 'scout').length).toBe(2);
  });

  it('only delivers radio news to agents within range', () => {
    const level = LEVELS[1];
    const s = createSim(level, { ...level.defaults, comm: 'radio', crew: { scout: 1 }, range: 6, decay: decayOf(60) }, levelSeed(1));
    const [scout, near, far] = [s.agents[0], s.agents[1], s.agents[2]];
    const d = s.deposits[0];
    // Park the scout beside the deposit, one hauler 5 cells away, one 12 cells away.
    for (const a of s.agents) [a.x, a.y] = [0, 0];
    [scout.x, scout.y] = [d.x - d.r - 3, d.y];
    [near.x, near.y] = [scout.x - 5, scout.y];
    [far.x, far.y] = [scout.x - 12, scout.y];
    scout.cd = near.cd = far.cd = 0;
    step(s);
    expect(scout.known.get(d)?.first).toBe(true);
    expect(near.known.get(d)?.has).toBe(true);
    expect(near.known.get(d)?.first).toBe(false);
    expect(far.known.has(d)).toBe(false);
  });

  it('marks empty haulers that follow a radio lead', () => {
    const level = LEVELS[1];
    const s = createSim(level, { ...level.defaults, comm: 'radio', crew: { scout: 1 }, decay: decayOf(60) }, levelSeed(1));
    let sawLead = false;
    for (let t = 0; t < 600 && !s.over; t++) {
      step(s);
      for (const a of s.agents) {
        if (a.lead) expect(a.carry).toBe(0);
        if (a.lead === 'radio') sawLead = true;
      }
    }
    expect(sawLead).toBe(true);
  });

  it('never puts two agents on one cell outside the shared zones', () => {
    const level = LEVELS[2];
    const s = createSim(level, { ...level.defaults, policy: 2, decay: decayOf(60) }, levelSeed(2));
    for (let t = 0; t < 600 && !s.over; t++) {
      step(s);
      const taken = new Set<number>();
      for (const a of s.agents) {
        const i = s.grid.idx(a.x, a.y);
        if (s.free[i]) continue;
        expect(taken.has(i)).toBe(false);
        taken.add(i);
      }
    }
  });
});

describe('mission lessons', () => {
  it('First Light: a silent fleet with no scouts misses quota, scouts with trails make it', () => {
    expect(play(0).over).toBe('lose');
    expect(play(0, { comm: 'trails', crew: { scout: 2 } }).over).toBe('win');
  });

  it('Needle Field: sharing news beats staying silent', () => {
    expect(play(1, { comm: 'silent', crew: { scout: 0 } }).over).toBe('lose');
    expect(play(1).over).toBe('win');
    expect(play(1, { comm: 'radio', crew: { scout: 1 } }).over).toBe('win');
  });

  it('Needle Field: a short radio range leaves finds unheard and runs slower', () => {
    const short = play(1, { comm: 'radio', crew: { scout: 1 }, range: 4 });
    const long = play(1, { comm: 'radio', crew: { scout: 1 }, range: 16 });
    expect(short.unheard).toBeGreaterThan(long.unheard);
    expect(long.tick).toBeLessThan(short.tick);
  });

  it('The Gap: Stubborn deadlocks, Priority gets through', () => {
    const stubborn = play(2, { policy: 0 });
    expect(stubborn.over).toBe('lose');
    expect(stubborn.peakStuck).toBeGreaterThanOrEqual(2);
    const shuffle = play(2, { policy: 1 });
    const priority = play(2, { policy: 2 });
    expect(priority.over).toBe('win');
    expect(priority.delivered).toBeGreaterThan(shuffle.delivered);
    expect(starsFor(priority)).toBeGreaterThan(0);
  });

  it('Free Play builds a playable map for many seeds', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const level = LEVELS[4];
      const s = createSim(level, { ...level.defaults, decay: decayOf(60) }, seed);
      expect(s.deposits.length).toBeGreaterThanOrEqual(3);
      expect(s.quota).toBeGreaterThan(0);
      for (const d of s.deposits) expect(s.distBase[s.grid.idx(d.x, d.y)]).toBeLessThan(9999);
    }
  });
});

describe('Running Dry', () => {
  // Like the browser: load the mission on its defaults, then change the rules, across many fleets.
  const winRate = (patch: Partial<Config>) => {
    const level = LEVELS[3];
    let wins = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const d = level.defaults;
      const s = createSim(level, { ...d, decay: decayOf(d.memory) }, seed);
      applyConfig(s, patch);
      if (runToEnd(s).over === 'win') wins++;
    }
    return wins / 20;
  };

  it('rewards fast news of new deposits: radio with real range wins, trails usually do not', () => {
    expect(winRate({ comm: 'radio', crew: { scout: 1 }, range: 12 })).toBe(1);
    expect(winRate({ comm: 'radio', crew: { scout: 2 }, range: 16 })).toBe(1);
    expect(winRate({})).toBeLessThanOrEqual(0.5);
  });

  it('explains the loss in terms of how news travels', () => {
    const lost = play(3);
    expect(lost.over).toBe('lose');
    expect(debrief(lost).some((t) => t.includes('radio spreads a sighting'))).toBe(true);
  });
});

describe('debrief', () => {
  it('never points past the last mission', () => {
    const last = LEVELS.length - 1;
    for (let seed = 1; seed <= 5; seed++) {
      const s = play(last, {}, seed);
      if (s.over === 'win') expect(debrief(s).join(' ')).not.toContain('next mission');
    }
  });
});

describe('scale', () => {
  const sandbox = LEVELS.findIndex((l) => l.id === 'sandbox');

  it('Sandbox builds a large, playable map with a fleet to match', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const level = LEVELS[sandbox];
      const s = createSim(level, { ...level.defaults, decay: decayOf(level.defaults.memory) }, seed);
      expect([s.grid.w, s.grid.h]).toEqual([MAP_SIZES.large.w, MAP_SIZES.large.h]);
      expect(s.deposits.length).toBeGreaterThanOrEqual(12);
      expect(s.agents.length).toBe(level.budget);
      for (const d of s.deposits) expect(s.distBase[s.grid.idx(d.x, d.y)]).toBeLessThan(9999);
    }
  });

  it('Sandbox is winnable with its default rules', () => {
    let wins = 0;
    for (let seed = 1; seed <= 5; seed++) if (play(sandbox, {}, seed).over === 'win') wins++;
    expect(wins).toBeGreaterThanOrEqual(4);
  });

  it('the fleet plan always fields at least one hauler and never exceeds the budget', () => {
    const level = LEVELS[1];
    const s = createSim(level, { ...level.defaults, comm: 'radio', crew: { scout: 99 }, decay: decayOf(60) }, 1);
    const haulers = s.agents.filter((a) => a.role === 'hauler').length;
    const cost = s.agents.reduce((sum, a) => sum + ROLES[a.role].cost, 0);
    expect(haulers).toBeGreaterThanOrEqual(1);
    expect(cost).toBe(level.budget - 3);
    expect(s.cfg.crew.scout).toBe(level.budget - 3 - 1);
  });
});
