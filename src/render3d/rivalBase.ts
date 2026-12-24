import { rivalFleet } from '../sim';
import type { Fleet, Sim } from '../sim';

/**
 * The rival fleet whose base the map draws, as 2D does: on Mimic its base is the mimics' nest, and a mimic colony set
 * to start with no mimics is no colony, so no nest is drawn.
 */
export function drawnRival(s: Sim): Fleet | null {
  const rival = rivalFleet(s);
  if (rival && s.level.mimic && !rival.startCfg.crew.mimic) return null;
  return rival;
}

/** The label on the rival's base: the mimics' nest on Mimic. */
export const rivalBaseLabel = (s: Sim) => (s.level.trade ? 'MINERS' : s.level.mimic ? 'MIMICS' : 'RIVAL');
