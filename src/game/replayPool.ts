import { runJob } from '../sim/jobs';
import type { Job, JobResult } from '../sim/jobs';
import type { RunBase } from '../sim';

/** A job sent to a worker, and what comes back. */
export interface Request {
  id: number;
  base: RunBase;
  job: Job;
}
export interface Reply {
  id: number;
  result?: JobResult;
  error?: string;
}

interface Task extends Request {
  batch: { cancelled: boolean };
  onResult: (r: JobResult) => void;
}

/** Workers to run at once: one fewer than the computer's cores, so the page keeps one, and at most four. */
const poolSize = () => Math.max(1, Math.min(4, ((typeof navigator !== 'undefined' && navigator.hardwareConcurrency) || 2) - 1));

const queue: Task[] = [];
const busy = new Map<Worker, Task>();
let idle: Worker[] = [];
/** Null until the first job; false once workers are found not to work here, and every job then runs on the page. */
let workers: Worker[] | false | null = null;
let nextId = 1;
let mainThreadBusy = false;

function startWorkers(): Worker[] | false {
  if (typeof Worker === 'undefined') return false;
  try {
    const out: Worker[] = [];
    for (let k = 0; k < poolSize(); k++) {
      const w = new Worker(new URL('./replay.worker.ts', import.meta.url), { type: 'module' });
      w.onmessage = (e: MessageEvent<Reply>) => finished(w, e.data);
      w.onerror = (e) => {
        e.preventDefault();
        giveUp(`a replay worker failed: ${e.message}`);
      };
      out.push(w);
    }
    return out;
  } catch (err) {
    console.warn('Replays run on the page: workers could not start.', err);
    return false;
  }
}

/** Workers do not work here: stop them, and run everything still owed on the page. */
function giveUp(why: string) {
  if (!workers) return;
  console.warn(`Replays run on the page from now on: ${why}`);
  for (const w of workers) w.terminate();
  // Jobs that were running in a worker go back to the front of the queue.
  queue.unshift(...busy.values());
  busy.clear();
  idle = [];
  workers = false;
  pump();
}

function finished(w: Worker, reply: Reply) {
  const task = busy.get(w);
  busy.delete(w);
  idle.push(w);
  if (task && !task.batch.cancelled) {
    if (reply.result) task.onResult(reply.result);
    else console.error(`A replay failed: ${reply.error}`);
  }
  pump();
}

/** Hands queued jobs to idle workers, or, without workers, runs the next one on the page in its own task. */
function pump() {
  while (queue.length && queue[0].batch.cancelled) queue.shift();
  if (!queue.length) return;
  if (workers === null) {
    workers = startWorkers();
    if (workers) idle = [...workers];
  }
  if (workers) {
    while (idle.length && queue.length) {
      const task = queue.shift()!;
      if (task.batch.cancelled) continue;
      const w = idle.shift()!;
      busy.set(w, task);
      w.postMessage({ id: task.id, base: task.base, job: task.job } satisfies Request);
    }
    return;
  }
  // On the page, one job per browser task, so the page stays responsive between them.
  if (mainThreadBusy) return;
  mainThreadBusy = true;
  setTimeout(() => {
    mainThreadBusy = false;
    const task = queue.shift();
    if (task && !task.batch.cancelled) {
      try {
        task.onResult(runJob(task.base, task.job));
      } catch (err) {
        console.error('A replay failed:', err);
      }
    }
    pump();
  }, 0);
}

/**
 * Queues jobs on one run and calls `onResult` with each job's index as it finishes, in whatever order they finish.
 * Several run at once in Web Workers; where workers are unavailable they run on the page, one per browser task.
 * Returns a function that cancels whatever has not finished; a cancelled job's result is never delivered.
 */
export function runJobs(base: RunBase, jobs: Job[], onResult: (index: number, r: JobResult) => void): () => void {
  const batch = { cancelled: false };
  jobs.forEach((job, i) => queue.push({ id: nextId++, base, job, batch, onResult: (r) => onResult(i, r) }));
  pump();
  return () => {
    batch.cancelled = true;
  };
}
