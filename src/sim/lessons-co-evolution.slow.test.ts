import { describe, it } from 'vitest';
import { checkObserved } from './lessonChecks';

describe('lessons over many dice', () => {
  it("co-evolution: the claim holds, and the mission's own seed never goes against it", () => checkObserved('co-evolution'), 3_600_000);
});
