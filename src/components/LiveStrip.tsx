import { useState } from 'react';
import type { Sim } from '../sim';
import { RoleTimeline, TypeMix, TypeYield } from './Dynamics';

/**
 * Charts drawn as the run goes, under the map: the one or two that carry this mission's lesson, so the player sees
 * the switch happen rather than reading about it afterwards. Missions without one show nothing. They are the run
 * report's charts, on the same time axis, filling in from the left.
 */
export function LiveStrip({ sim }: { sim: Sim }) {
  const [open, setOpen] = useState(true);
  const charts = sim.fleets[0].cfg.evolve ? (
    <>
      <h3>The colony's make-up</h3>
      <TypeMix sim={sim} compact />
      <h3>Ore each hauler brings home</h3>
      <TypeYield sim={sim} compact />
    </>
  ) : sim.level.switching ? (
    <>
      <h3>Hauling and digging</h3>
      <RoleTimeline sim={sim} />
    </>
  ) : null;
  if (!charts) return null;
  return (
    <section className="live-strip" aria-label="Live charts">
      <button type="button" className="btn live-toggle" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        {open ? 'Hide live charts' : 'Show live charts'}
      </button>
      {open && (sim.trace.growth.length > 1 || sim.trace.haulerSeries.length > 1 ? charts : <p className="note">The charts fill in as the run goes.</p>)}
    </section>
  );
}
