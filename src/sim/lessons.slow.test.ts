import { describe, expect, it } from 'vitest';
import { checkCompared, checkObserved, COMPARED, OBSERVED, OWN_FILE } from './lessonChecks';

// Every mission's claim, but for those with a file of their own (lessonChecks.ts).
const here = (ids: string[]) => ids.filter((id) => !OWN_FILE.includes(id));

describe('lessons over many dice', () => {
  it.each(here(COMPARED))('%s: the claim holds from the defaults and from the other side', (id) => checkCompared(id), 900_000);
  it.each(here(OBSERVED))("%s: the claim holds, and the mission's own seed never goes against it", (id) => checkObserved(id), 900_000);

  it('the missions with a file of their own are checked there', () => {
    const files = Object.values(import.meta.glob('./lessons-*.slow.test.ts', { query: '?raw', import: 'default', eager: true })) as string[];
    for (const id of OWN_FILE) expect(files.some((f) => f.includes(`('${id}')`)), id).toBe(true);
  });
});
