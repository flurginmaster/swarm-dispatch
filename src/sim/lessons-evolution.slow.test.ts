import { describe, it } from 'vitest';
import { checkObserved } from './lessonChecks';

describe('lessons over many dice', () => {
  it("evolution: the claim holds, and the mission's own seed never goes against it", () => checkObserved('evolution'), 1_800_000);
});
