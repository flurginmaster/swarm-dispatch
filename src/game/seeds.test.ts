import { describe, expect, it } from 'vitest';
import { LEVELS, createSim, levelSeed, step, withDefaults } from '../sim';
import { dealsNew, freshSeed, newSeedLabel, seedForNext } from './seeds';

const index = (id: string) => LEVELS.findIndex((l) => l.id === id);
const FOUR = ['free-play', 'sandbox', 'shifting-ground', 'all-hands'];

/** The map and whatever has fallen in, after a few minutes of play. */
function picture(levelIndex: number, seed: number) {
  const level = LEVELS[levelIndex];
  const s = createSim(level, withDefaults(level), seed);
  while (s.tick < 3000 && !s.over) step(s);
  return JSON.stringify({ rock: Array.from(s.rock), rubble: Array.from(s.rubble), falls: s.falls, delivered: s.trace.delivered });
}

describe('which missions deal new seeds', () => {
  it('are the four with a random map or random falls, each with its own button', () => {
    expect(LEVELS.filter((_, i) => dealsNew(i)).map((l) => l.id).sort()).toEqual([...FOUR].sort());
    expect(FOUR.map((id) => newSeedLabel(index(id)))).toEqual(['New map', 'New map', 'New cave-ins', 'New rockfalls']);
    LEVELS.forEach((l, i) => {
      if (!FOUR.includes(l.id)) expect(newSeedLabel(i), l.id).toBeNull();
    });
  });
});

describe('the seed for the next run', () => {
  it('stays the same for Reset map, Try again and starting again, on every mission', () => {
    LEVELS.forEach((l, i) => expect(seedForNext('again', i, 12345, () => 0.5), l.id).toBe(12345));
  });

  it('is new on opening a mission or asking for a new map, on the four; otherwise the mission keeps its own', () => {
    LEVELS.forEach((l, i) => {
      for (const how of ['open', 'new'] as const) {
        const seed = seedForNext(how, i, 12345, () => 0.25);
        expect(seed, `${l.id} ${how}`).toBe(dealsNew(i) ? (0.25 * 1e9) | 0 : levelSeed(i));
      }
    });
    expect(freshSeed(index('free-play'), () => 0.1)).not.toBe(freshSeed(index('free-play'), () => 0.2));
  });

  it('plays the same map and falls again on the same seed, and a different one on a new seed, on each of the four', () => {
    for (const id of FOUR) {
      const i = index(id);
      const a = freshSeed(i, () => 0.31);
      const b = freshSeed(i, () => 0.77);
      expect(picture(i, a), id).toBe(picture(i, a));
      expect(picture(i, b), id).not.toBe(picture(i, a));
    }
  }, 120_000);
});
