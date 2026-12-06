import { runJob } from '../sim/jobs';
import type { Request, Reply } from './replayPool';

// A Web Worker that runs the run report's replays off the page's thread. It holds its own copy of the sim code and
// looks each mission up by id, so a replay here plays exactly as it would on the page.
const ctx = self as unknown as { onmessage: ((e: MessageEvent<Request>) => void) | null; postMessage: (m: Reply) => void };

ctx.onmessage = (e) => {
  const { id, base, job } = e.data;
  try {
    ctx.postMessage({ id, result: runJob(base, job) });
  } catch (err) {
    ctx.postMessage({ id, error: err instanceof Error ? err.message : String(err) });
  }
};
