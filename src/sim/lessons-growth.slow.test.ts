import { describe, it } from 'vitest';
import { checkGrowing, GROWING } from './lessonChecks';

describe('lessons over many dice', () => {
  it.each(GROWING)("%s: the claim holds from both sides, and on the mission's own seed", (id) => checkGrowing(id), 900_000);
});
