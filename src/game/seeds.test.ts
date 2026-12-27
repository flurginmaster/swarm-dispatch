import { describe, expect, it } from 'vitest';
import { LEVELS, createSim, levelSeed, step, withDefaults } from '../sim';
import { freshDice, mapSeedFor, newMaps, newSeedLabel } from './seeds';

const index = (id: string) => LEVELS.findIndex((l) => l.id === id);
const RANDOM = ['free-play', 'sandbox'];

/** The map as dealt, before anything happens on it. */
function ground(levelIndex: number, seed: number, dice: number) {
  const level = LEVELS[levelIndex];
  const s = createSim(level, withDefaults(level), seed, dice);
  return JSON.stringify({ rock: Array.from(s.rock), rubble: Array.from(s.rubble), deposits: s.deposits.map((d) => [d.x, d.y, d.amt]) });
}

/** What happened on it, after a few minutes of play. */
function play(levelIndex: number, seed: number, dice: number) {
  const level = LEVELS[levelIndex];
  const s = createSim(level, withDefaults(level), seed, dice);
  while (s.tick < 3000 && !s.over) step(s);
  return JSON.stringify({ rubble: Array.from(s.rubble), falls: s.falls, delivered: s.trace.delivered, at: s.agents.map((a) => [a.x, a.y]) });
}

describe('which missions deal new maps', () => {
  it('are the two with a random map, each with a New map button; no other mission has a button', () => {
    expect(LEVELS.filter((_, i) => newMaps(i)).map((l) => l.id).sort()).toEqual([...RANDOM].sort());
    LEVELS.forEach((l, i) => expect(newSeedLabel(i), l.id).toBe(RANDOM.includes(l.id) ? 'New map' : null));
  });
});

describe('the map for the next run', () => {
  it('is always its own on a scripted mission', () => {
    LEVELS.forEach((l, i) => {
      if (newMaps(i)) return;
      for (const how of ['open', 'new', 'again'] as const) expect(mapSeedFor(how, i, 12345, () => 0.25), `${l.id} ${how}`).toBe(levelSeed(i));
    });
  });

  it('on a random mission, is kept by Reset map, Try again and starting again, and new on opening it or asking for a new map', () => {
    for (const id of RANDOM) {
      const i = index(id);
      expect(mapSeedFor('again', i, 12345, () => 0.25), id).toBe(12345);
      for (const how of ['open', 'new'] as const) expect(mapSeedFor(how, i, 12345, () => 0.25), `${id} ${how}`).toBe((0.25 * 1e9) | 0);
    }
    expect(freshDice(() => 0.1)).not.toBe(freshDice(() => 0.2));
  });
});

describe('new dice', () => {
  const SOME = ['free-play', 'sandbox', 'shifting-ground', 'all-hands', 'relocation'];

  it('keep the map, and play the run differently, on missions with random maps, random falls or a colony that may move', () => {
    for (const id of SOME) {
      const i = index(id);
      const seed = mapSeedFor('open', i, 0, () => 0.31);
      expect(ground(i, seed, 11), id).toBe(ground(i, seed, 22));
      expect(play(i, seed, 11), id).not.toBe(play(i, seed, 22));
    }
  }, 120_000);

  it('replay a run exactly with the same seed and dice', () => {
    for (const id of SOME) {
      const i = index(id);
      expect(play(i, levelSeed(i), 33), id).toBe(play(i, levelSeed(i), 33));
    }
  }, 120_000);
});
