import { describe, expect, it } from 'vitest';
import { centerOn, clampCamera, fitCamera, fitCell, maxZoom, minimapRect, toView, toWorld, zoomAt } from './camera';

const large = { w: 88, h: 56 };
const W = 880;
const H = 560;

describe('camera', () => {
  it('fits the whole map at zoom 1', () => {
    const v = toView(fitCamera(), W, H, large);
    expect(v.cell).toBe(10);
    expect(toWorld(v, W, H)).toEqual({ x: 88, y: 56 });
  });

  it('keeps the map point under the cursor still while zooming', () => {
    const cam = zoomAt(fitCamera(), 2, 300, 200, W, H, large);
    const before = toWorld(toView(fitCamera(), W, H, large), 300, 200);
    const after = toWorld(toView(cam, W, H, large), 300, 200);
    expect(cam.zoom).toBe(2);
    expect(after.x).toBeCloseTo(before.x);
    expect(after.y).toBeCloseTo(before.y);
  });

  it('never zooms out past the whole map, or in past the pixel limit', () => {
    expect(clampCamera({ zoom: 0.3, x: 5, y: 5 }, W, H, large)).toEqual(fitCamera());
    const z = clampCamera({ zoom: 99, x: 0, y: 0 }, W, H, large).zoom;
    expect(z).toBe(maxZoom(W, large));
    expect(fitCell(W, large) * z).toBe(36);
  });

  it('keeps the view inside the map when centering near an edge', () => {
    const cam = centerOn({ zoom: 2, x: 0, y: 0 }, 87, 55, W, H, large);
    // At zoom 2 the view is 44 by 28 cells, so it can start no further than 44, 28.
    expect(cam.x).toBeCloseTo(44);
    expect(cam.y).toBeCloseTo(28);
  });

  it('puts the minimap inside the canvas with the map proportions', () => {
    const m = minimapRect({ width: W, height: H }, large);
    expect(m.x + m.w).toBeLessThanOrEqual(W);
    expect(m.y + m.h).toBeLessThanOrEqual(H);
    expect(m.w / m.h).toBeCloseTo(88 / 56, 1);
  });
});
