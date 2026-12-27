import { runFrom } from './sim';
import type { RunBase } from './sim';
import { replayFrom } from './report';
import type { Replay, Variant } from './report';
import { lessonOf, scoreOf } from './lessons';
import type { Observed, Score } from './lessons';

/**
 * The run report's replays as jobs: plain data in, plain data out, so they can run in a Web Worker as well as on
 * the page. Each is one of the report's three kinds:
 * - `replay`: a what-if row, the run's opening rules with one change, on a seed;
 * - `observe`: the mission's claim checked on the run itself, replayed on a seed;
 * - `pair`: the claim's two sides on a seed, scored on its measure. `withMine` false skips the player's side when
 *   the page already has that run.
 */
export type Job =
  | { kind: 'replay'; variant: Variant; seed: number; mine: boolean }
  | { kind: 'observe'; seed: number }
  | { kind: 'pair'; seed: number; withMine: boolean };

export type JobResult =
  | { kind: 'replay'; replay: Replay }
  | { kind: 'observe'; observed: Observed }
  | { kind: 'pair'; mine: Score | null; other: Score };

/** Runs one job. Deterministic: the same base and job give the same result on any thread. */
export function runJob(base: RunBase, job: Job): JobResult {
  if (job.kind === 'replay') return { kind: 'replay', replay: replayFrom(base, job.variant, job.seed, job.mine) };
  const found = lessonOf(base.levelId, base.start);
  if (!found) throw new Error(`Mission "${base.levelId}" has no lesson to check`);
  if (job.kind === 'observe') {
    if (!found.lesson.observe) throw new Error(`Mission "${base.levelId}" has no claim about the run itself`);
    return { kind: 'observe', observed: found.lesson.observe.of(runFrom(base, {}, job.seed)) };
  }
  if (!found.side) throw new Error(`Mission "${base.levelId}" has no other side to compare against`);
  const stop = found.lesson.measure?.done;
  return {
    kind: 'pair',
    mine: job.withMine ? scoreOf(found.lesson, runFrom(base, {}, job.seed, stop)) : null,
    other: scoreOf(found.lesson, runFrom(base, found.side.patch, job.seed, stop)),
  };
}
