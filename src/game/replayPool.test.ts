import { describe, expect, it } from 'vitest';
import {
  LEVELS, MINE, createSim, extraSeeds, judge, lessonFor, levelSeed, replay, runBaseOf, runToEnd, runWith, variantsFor, withDefaults,
} from '../sim';
import type { Sim } from '../sim';
import { runJob } from '../sim/jobs';
import type { JobResult } from '../sim/jobs';
import { runJobs } from './replayPool';

const finished = (id: string): Sim => {
  const li = LEVELS.findIndex((l) => l.id === id);
  return runToEnd(createSim(LEVELS[li], withDefaults(LEVELS[li]), levelSeed(li)));
};
/** What a worker receives: the base after a trip through postMessage's structured clone. */
const posted = (s: Sim) => structuredClone(runBaseOf(s));

describe('replays from plain data, as a worker runs them', () => {
  it('match replays from the run itself, on every mission', () => {
    for (const level of LEVELS) {
      const s = finished(level.id);
      const v = variantsFor(s)[0] ?? MINE;
      const seed = extraSeeds(s)[0];
      const viaWorker = runJob(posted(s), { kind: 'replay', variant: v, seed, mine: false });
      expect(viaWorker.kind).toBe('replay');
      expect(JSON.stringify((viaWorker as Extract<JobResult, { kind: 'replay' }>).replay), level.id).toBe(JSON.stringify(replay(s, v, seed)));
    }
  }, 600_000);

  it("replay the run itself exactly on the run's own seed", () => {
    for (const id of ['first-light', 'contested-ground', 'two-fleets', 'evolution']) {
      const s = finished(id);
      const r = runJob(posted(s), { kind: 'replay', variant: MINE, seed: s.seed, mine: true }) as Extract<JobResult, { kind: 'replay' }>;
      expect(r.replay.series, id).toEqual(s.trace.delivered);
      expect(r.replay.delivered, id).toBe(s.fleets[0].delivered);
    }
  }, 300_000);

  it("judge a mission's claim as the page does", () => {
    for (const id of ['first-light', 'the-gap', 'contested-ground']) {
      const s = finished(id);
      const found = lessonFor(s)!;
      const seed = extraSeeds(s)[1];
      const r = runJob(posted(s), { kind: 'pair', seed, withMine: true }) as Extract<JobResult, { kind: 'pair' }>;
      const direct = judge(found.lesson, found.side!, runWith(s, {}, seed), runWith(s, found.side!.patch, seed));
      expect({ mine: r.mine!.value, other: r.other.value, mineText: r.mine!.text, otherText: r.other.text }, id).toEqual({
        mine: direct.mine, other: direct.other, mineText: direct.mineText, otherText: direct.otherText,
      });
      const observe = found.lesson.observe;
      if (observe) {
        const o = runJob(posted(s), { kind: 'observe', seed }) as Extract<JobResult, { kind: 'observe' }>;
        expect(o.observed, id).toEqual(observe.of(runWith(s, {}, seed)));
      }
    }
  }, 300_000);
});

describe('the replay pool, where workers are unavailable (as in this test run)', () => {
  const s = finished('first-light');
  const jobs = extraSeeds(s, 3).map((seed) => ({ kind: 'replay' as const, variant: MINE, seed, mine: true }));

  it('delivers every result, each with its own index', async () => {
    const got = await new Promise<Map<number, JobResult>>((resolve) => {
      const out = new Map<number, JobResult>();
      runJobs(runBaseOf(s), jobs, (i, r) => {
        out.set(i, r);
        if (out.size === jobs.length) resolve(out);
      });
    });
    jobs.forEach((job, i) => {
      const r = got.get(i) as Extract<JobResult, { kind: 'replay' }>;
      expect(r.replay.delivered).toBe(replay(s, MINE, job.seed, true).delivered);
    });
  }, 120_000);

  it('delivers nothing once cancelled', async () => {
    let delivered = 0;
    const cancel = runJobs(runBaseOf(s), jobs, () => delivered++);
    cancel();
    // A later batch runs after anything the cancelled one would have run.
    await new Promise<void>((resolve) => runJobs(runBaseOf(s), jobs.slice(0, 1), () => resolve()));
    expect(delivered).toBe(0);
  }, 120_000);
});
