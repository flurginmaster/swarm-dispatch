import { describe, it } from 'vitest';
import { checkCompared } from './lessonChecks';

describe('lessons over many dice', () => {
  it("sandbox: the claim holds from the defaults and from the other side", () => checkCompared('sandbox'), 1_800_000);
});
