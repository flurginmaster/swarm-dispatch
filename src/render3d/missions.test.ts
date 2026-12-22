import { describe, expect, it } from 'vitest';
import { LEVELS } from '../sim/levels';
import { MISSIONS_3D, has3D } from './missions';

describe('missions with a 3D view', () => {
  it('names only missions that exist', () => {
    const ids = new Set(LEVELS.map((l) => l.id));
    for (const id of MISSIONS_3D) expect(ids.has(id), id).toBe(true);
  });

  it('has 3D for every mission but Mimic, which is not built yet', () => {
    expect(LEVELS.filter((l) => !has3D(l.id)).map((l) => l.id)).toEqual(['mimic']);
  });
});
