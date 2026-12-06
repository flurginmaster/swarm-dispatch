import { describe, expect, it } from 'vitest';
import { LEVELS, createSim, step, withDefaults } from '../sim';
import type { Sim } from '../sim';
import { runFrame } from './frame';

const sim = (id = 'first-light') => {
  const level = LEVELS.find((l) => l.id === id)!;
  return createSim(level, withDefaults(level), 7);
};

/** A clock that moves on `perCall` ms each time it is read, so a frame's cost is set by the test. */
const fakeClock = (perCall: number) => {
  let t = 0;
  return () => (t += perCall);
};

describe('the frame budget', () => {
  it('runs as many ticks as the speed owes when there is time', () => {
    const s = sim();
    // 1/60 s at 16× is 2.67 ticks; the part of a tick left over is carried to the next frame.
    const a = runFrame(s, 16, 0, 1000 / 60, fakeClock(0));
    expect(a.ran).toBe(2);
    expect(a.acc).toBeCloseTo(2.667 - 2, 2);
    const b = runFrame(s, 16, a.acc, 1000 / 60, fakeClock(0));
    expect(b.ran).toBe(3);
    expect(s.tick).toBe(5);
  });

  it('stops at the budget and drops the time it could not catch up on', () => {
    const s = sim();
    // Every tick "costs" 3 ms against an 8 ms budget: 64× owes 10.7 ticks a frame, but only 3 fit.
    const r = runFrame(s, 64, 0, 1000 / 60, fakeClock(3), 8);
    expect(r.ran).toBe(3);
    expect(r.acc).toBeLessThanOrEqual(1);
  });

  it('counts a long gap between frames, such as a tab in the background, as no more than 100 ms', () => {
    const s = sim();
    const r = runFrame(s, 1, 0, 60_000, fakeClock(0));
    expect(r.ran).toBe(1);
  });

  it('at Max, steps until the budget is spent, and at least once', () => {
    const a = runFrame(sim(), 'max', 0, 16, fakeClock(1), 8);
    expect(a.ran).toBe(8);
    expect(a.acc).toBe(0);
    const b = runFrame(sim(), 'max', 0, 16, fakeClock(50), 8);
    expect(b.ran).toBe(1);
  });

  it('stops at the end of a run', () => {
    const s = sim();
    while (s.tick < s.limit - 2) step(s);
    const r = runFrame(s, 'max', 0, 16, fakeClock(0.001), 8);
    expect(s.over).toBe('lose');
    expect(r.ran).toBeLessThanOrEqual(2);
    expect(r.acc).toBe(0);
  });
});

describe('a run at any speed', () => {
  const summary = (s: Sim) => JSON.stringify({ tick: s.tick, delivered: s.trace.delivered, genes: s.trace.growth.map((g) => g.genes) });

  it('comes out the same stepped one tick at a time or in frames at Max and 64×', () => {
    const plain = sim('evolution');
    while (plain.tick < 3000) step(plain);

    const fast = sim('evolution');
    // Frames of uneven size, from frame budgets cut short at random points.
    let k = 0;
    while (fast.tick < 3000) {
      const left = 3000 - fast.tick;
      const each = [1, 7, 40, 3, 120][k++ % 5];
      if (k % 2) runFrame(fast, 'max', 0, 16, fakeClock(8 / Math.min(each, left) + 1e-9), 8);
      else runFrame(fast, 64, 0, Math.min(16, (left / 640) * 1000), fakeClock(0));
    }
    expect(fast.tick).toBe(3000);
    expect(summary(fast)).toBe(summary(plain));
  });
});
