/**
 * The missions the 3D and 3D+ views are built for. On any other mission the map's 3D and 3D+ buttons are greyed
 * out, and a map already in 3D drops back to 2D. A new mission starts off this list: add it once both views draw
 * everything 2D draws for it (src/render/drawMap.ts).
 *
 * Kept apart from map3d.ts, so the map's switch can read it without fetching Three.js.
 */
export const MISSIONS_3D: ReadonlySet<string> = new Set([
  'first-light', 'needle-field', 'the-gap', 'running-dry', 'echo-canyon', 'shifting-ground', 'free-play', 'sandbox',
  'all-hands', 'common-picture', 'contested-ground', 'two-fleets', 'boom-and-bust', 'evolution', 'co-evolution',
  'lure', 'hidden-in-plain-sight',
  // Not yet: 'mimic' (mimics, their nest and the scent of home).
]);

/** Whether the 3D and 3D+ views are built for a mission. */
export const has3D = (levelId: string) => MISSIONS_3D.has(levelId);

/** What a greyed-out 3D button says, on hover and to a screen reader. */
export const NO_3D = '3D and 3D+ are not built for this mission yet';
