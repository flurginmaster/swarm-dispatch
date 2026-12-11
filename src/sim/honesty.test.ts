import { describe, expect, it } from 'vitest';
import { LEVELS, levelSeed } from './levels';
import { TRACE_EVERY, createSim, debrief, runToEnd, withDefaults } from './sim';
import { fallResponses, story } from './report';
import type { Sim } from './types';

/** What the report and the HUD say of a run must be true of it. Each case here is a wrong statement a review found. */
const play = (id: string, seed?: number): Sim => {
  const i = LEVELS.findIndex((l) => l.id === id);
  return runToEnd(createSim(LEVELS[i], withDefaults(LEVELS[i]), seed ?? levelSeed(i)));
};

describe('what the report says', () => {
  it('All Hands: each fall is told once, and one on a road already shut did not close it', () => {
    let late = 0;
    // On each of these seeds two falls land on the same tick.
    for (const seed of [316, 1229, 1331, 1592]) {
      const s = play('all-hands', seed);
      const falls = fallResponses(s);
      expect(falls.length).toBe(new Set(s.falls.map((f) => f.t)).size);
      const text = story(s);
      expect(new Set(text).size).toBe(text.length);
      for (const f of falls.filter((f) => f.closed && f.already)) {
        late++;
        // The road was shut at the sample before it fell.
        expect(s.trace.route[Math.ceil(f.t / TRACE_EVERY) - 1]).toBeGreaterThan(s.level.route!.open);
      }
      expect(text.filter((l) => l.includes('fell on a road already closed')).length).toBe(falls.filter((f) => f.closed && f.already).length);
    }
    expect(late).toBeGreaterThan(0);
  }, 120_000);

  it('Two Fleets: a deposit first seen already empty is not ore nobody heard of', () => {
    const s = play('two-fleets');
    const bare = s.trace.deposits.filter((d) => d.bare);
    expect(bare.length).toBeGreaterThan(0);
    for (const d of bare) {
      expect(d.emptied).toBeGreaterThanOrEqual(0);
      expect(story(s).some((l) => l.includes(`saw ore at (${d.x},${d.y})`))).toBe(false);
      expect(s.trace.moments.some((m) => m.kind === 'found' && m.text.includes(`ore at (${d.x},${d.y})`))).toBe(false);
    }
  }, 120_000);

  it("Co-evolution: each colony's losses are its own, and what to try next is this mission's", () => {
    const s = play('co-evolution');
    expect(s.fleets.every((f) => f.lost > 0)).toBe(true);
    expect(s.fleets.reduce((n, f) => n + f.lost, 0)).toBe(s.spilled);
    // Ore knocked loose is not a deposit, so neither the key moments nor the log speak of it running out.
    const at = new Set(s.trace.deposits.filter((d) => !d.dropped).map((d) => `(${d.x},${d.y})`));
    for (const m of s.trace.moments.filter((m) => m.kind === 'emptied')) expect(at).toContain(m.text.match(/[(][0-9]+,[0-9]+[)]/)![0]);
    for (const e of s.log.filter((e) => e.text.startsWith('took the last ore'))) expect(at).toContain(e.text.match(/[(][0-9]+,[0-9]+[)]/)![0]);
    const tips = debrief(s).join(' ');
    expect(tips).toMatch(/guard chart/);
    expect(tips).not.toMatch(/the one thing it had/);
  }, 300_000);
});
