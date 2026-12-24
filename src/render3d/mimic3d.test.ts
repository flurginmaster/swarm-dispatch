import { describe, expect, it } from 'vitest';
import { LEVELS, TPS, createSim, levelSeed, step, withDefaults } from '../sim';
import { AgentMirror3D } from './agentMirror';
import type { AgentPalette } from './agentMirror';
import { BASE_LABEL_CELL_PX, BillboardLabelCache3D } from './hudAndLabels';
import { WorldLayers3D } from './worldLayers';
import type { WorldLayersPalette } from './worldLayers';

// Mimic in 3D and 3D+: what 2D draws for it (src/render/drawMap.ts), read from the run and never written back.

const PALETTE: AgentPalette = {
  scout: '#4cc9f0', hauler: '#f4a261', beacon: '#a8dadc', digger: '#e9c46a', guard: '#8ac926', forger: '#2fd6b8',
  mimic: '#2fd6b8', miner: '#c3a6ff', food: '#a8d84e', ore: '#ffbe0b', rubble: '#5e4c3c', trail: '#2fd6b8', danger: '#e63946', lead: '#90be6d',
  fleetB: '#b5179e', types: ['#4895ef', '#4cc9f0', '#f4a261', '#f77f00'],
};
const WORLD: WorldLayersPalette = {
  ink: '#dbe6ea', trail: '#2fd6b8', fleetB: '#9be26b', danger: '#ff6464', radio: '#c792ff', ore: '#e5803c', beacon: '#f78fb3',
};
const HUD = { danger: '#ff6464', line: '#2a3a44', ink: '#dbe6ea', mute: '#7a8f9b', fleetB: '#9be26b' };
const FRAME = { dtMs: 16, speed: 1 as const, running: true, viewFleet: null };

const idx = LEVELS.findIndex((l) => l.id === 'mimic');
const level = LEVELS[idx];
const mimicSim = (mimics?: number) =>
  createSim(level, withDefaults(level, mimics == null ? level.defaults : { ...level.defaults, mimics }), levelSeed(idx));

describe('Mimic in 3D', () => {
  it('draws each mimic in the rival red, with its house in the fooled colony\'s trail colour, small while it putters', () => {
    const s = mimicSim();
    for (let t = 0; t < 30 * TPS; t++) step(s);
    const snap = new AgentMirror3D().update(s, PALETTE, FRAME);
    const mimics = snap.agents.slice(0, snap.count).filter((p) => p.role === 'mimic');
    expect(mimics.length).toBeGreaterThan(0);
    for (const p of mimics) {
      const a = s.agents.find((x) => x.id === p.id)!;
      expect(p.opponent).toBe(true);
      expect(p.color).toBe(PALETTE.danger);
      expect(p.rigColor).toBe(PALETTE.trail);
      expect(p.resting).toBe(a.state === 'putter');
    }
    // No other role is drawn resting.
    expect(snap.agents.slice(0, snap.count).some((p) => p.role !== 'mimic' && p.resting)).toBe(false);
  });

  it('rings a hauler wary of the scent of home, fading as its wariness runs out', () => {
    const s = mimicSim();
    step(s);
    const hauler = s.agents.find((a) => a.role === 'hauler')!;
    const wary = level.mimic!.wary * TPS;
    const waryOf = () => new AgentMirror3D().update(s, PALETTE, FRAME).agents.find((p) => p.id === hauler.id)!.wary;
    expect(waryOf()).toBe(0);
    hauler.waryUntil = s.tick + wary;
    expect(waryOf()).toBeCloseTo(1, 6);
    hauler.waryUntil = s.tick + wary / 2;
    expect(waryOf()).toBeCloseTo(0.5, 6);
  });

  it('folds the scent of home into the colony\'s trail at half strength, with the red tell of false scent', () => {
    const s = mimicSim();
    step(s);
    const f = s.fleets[0];
    let cell = -1;
    for (let i = 0; i < s.grid.size && cell < 0; i++) if (s.shown[i] && !s.rock[i] && f.ph[i] === 0) cell = i;
    expect(cell).toBeGreaterThanOrEqual(0);
    f.homeScent![cell] = 4;
    const snap = new WorldLayers3D().update(s, WORLD, { ...FRAME, cellPx: 12 });
    const wx = (cell % s.grid.w) + 0.5 - s.grid.w / 2;
    const wz = Math.floor(cell / s.grid.w) + 0.5 - s.grid.h / 2;
    let alpha = -1;
    for (let k = 0; k < snap.scentCount; k++)
      if (snap.scentData[k * 4] === wx && snap.scentData[k * 4 + 1] === wz) alpha = snap.scentData[k * 4 + 2];
    // Half of 4 is 2: min(0.75, 0.12 + 2 / 4), as a trail of strength 2.
    expect(alpha).toBeCloseTo(0.62, 6);
    let told = false;
    for (let k = 0; k < snap.forgedScentCount; k++)
      if (snap.forgedScentData[k * 2] === wx && snap.forgedScentData[k * 2 + 1] === wz) told = true;
    expect(told).toBe(true);
  });

  it('labels the mimics\' nest, and draws none when the mimics start at 0, as 2D does', () => {
    for (const [mimics, shown] of [[undefined, true], [0, false]] as const) {
      const s = mimicSim(mimics);
      const nest = s.fleets.find((f) => f.opponent)!.base;
      s.shown[s.grid.idx(nest.x, nest.y)] = 1;
      const world = new WorldLayers3D().update(s, WORLD, { ...FRAME, cellPx: 12 });
      expect(world.bases.slice(0, world.baseCount).some((b) => b.opponent), `mimics ${mimics}`).toBe(shown);
      const labels = new BillboardLabelCache3D().update(s, HUD, { viewFleet: null, cellPx: BASE_LABEL_CELL_PX }).labels;
      expect(labels.some((l) => l.text === 'MIMICS'), `mimics ${mimics}`).toBe(shown);
      expect(labels.some((l) => l.text === 'RIVAL')).toBe(false);
    }
  });
});
