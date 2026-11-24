/** What part of the map is on screen. x and y are the top-left corner, in cells. */
export interface Camera {
  zoom: number;
  x: number;
  y: number;
}

/** A camera resolved against a canvas size: everything the renderer needs. */
export interface View extends Camera {
  /** Canvas size in CSS pixels. */
  width: number;
  height: number;
  /** Pixels per cell at this zoom. */
  cell: number;
}

interface GridSize {
  w: number;
  h: number;
}

/** Zoom never goes past this many pixels per cell. */
const MAX_CELL_PX = 36;

export const fitCamera = (): Camera => ({ zoom: 1, x: 0, y: 0 });

/** Pixels per cell when the whole map fits the canvas width. */
export const fitCell = (width: number, grid: GridSize) => width / grid.w;

export const maxZoom = (width: number, grid: GridSize) => Math.max(1, MAX_CELL_PX / fitCell(width, grid));

/** Keep zoom in range and the view inside the map. */
export function clampCamera(cam: Camera, width: number, height: number, grid: GridSize): Camera {
  const zoom = Math.min(maxZoom(width, grid), Math.max(1, cam.zoom));
  const cell = fitCell(width, grid) * zoom;
  const maxX = Math.max(0, grid.w - width / cell);
  const maxY = Math.max(0, grid.h - height / cell);
  return {
    zoom,
    x: Math.min(maxX, Math.max(0, cam.x)),
    y: Math.min(maxY, Math.max(0, cam.y)),
  };
}

export function toView(cam: Camera, width: number, height: number, grid: GridSize): View {
  return { ...cam, width, height, cell: fitCell(width, grid) * cam.zoom };
}

/** Zoom by a factor, keeping the map point under (px, py) still on screen. */
export function zoomAt(cam: Camera, factor: number, px: number, py: number, width: number, height: number, grid: GridSize): Camera {
  const before = fitCell(width, grid) * cam.zoom;
  const wx = cam.x + px / before;
  const wy = cam.y + py / before;
  const next = clampCamera({ ...cam, zoom: cam.zoom * factor }, width, height, grid);
  const after = fitCell(width, grid) * next.zoom;
  return clampCamera({ zoom: next.zoom, x: wx - px / after, y: wy - py / after }, width, height, grid);
}

/** Center the view on a map point. */
export function centerOn(cam: Camera, wx: number, wy: number, width: number, height: number, grid: GridSize): Camera {
  const cell = fitCell(width, grid) * cam.zoom;
  return clampCamera({ ...cam, x: wx - width / cell / 2, y: wy - height / cell / 2 }, width, height, grid);
}

/** Map coordinates (in cells, fractional) of a canvas pixel. */
export const toWorld = (view: View, px: number, py: number) => ({
  x: view.x + px / view.cell,
  y: view.y + py / view.cell,
});

/** Where the minimap sits on the canvas: bottom-right, about a quarter of the width. */
export function minimapRect(view: Pick<View, 'width' | 'height'>, grid: GridSize) {
  const w = Math.round(Math.min(180, view.width * 0.28));
  const h = Math.round((w * grid.h) / grid.w);
  return { x: view.width - w - 10, y: view.height - h - 12, w, h };
}
