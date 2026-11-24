import { DIRS, H, PING_TICKS, W, idx, vision } from '../sim';
import type { Sim } from '../sim';

export interface Palette {
  ground: string;
  fog: string;
  rock: string;
  scout: string;
  hauler: string;
  ore: string;
  trail: string;
  danger: string;
  ink: string;
  mute: string;
  line: string;
  lead: string;
  radio: string;
}

/** Read the canvas palette from the CSS custom properties, so the page and the map share one set of tokens. */
export function readPalette(el: Element): Palette {
  const css = getComputedStyle(el);
  const v = (n: string) => css.getPropertyValue(n).trim();
  return {
    ground: v('--ground'), fog: v('--fog'), rock: v('--rock'), scout: v('--scout'), hauler: v('--hauler'),
    ore: v('--ore'), trail: v('--trail'), danger: v('--danger'), ink: v('--ink'), mute: v('--mute'), line: v('--line'),
    lead: v('--lead'), radio: v('--radio'),
  };
}

const TAU = Math.PI * 2;

/** Draw one frame. Also eases each agent's render position toward its cell. */
export function drawMap(cx: CanvasRenderingContext2D, s: Sim, c: number, selectedId: number | null, P: Palette) {
  cx.fillStyle = P.ground;
  cx.fillRect(0, 0, W * c, H * c);

  // Terrain, fog and scent.
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = idx(x, y);
      if (!s.seen[i]) {
        cx.fillStyle = P.fog;
        cx.fillRect(x * c, y * c, c + 0.5, c + 0.5);
        continue;
      }
      if (s.rock[i]) {
        cx.fillStyle = P.rock;
        cx.fillRect(x * c, y * c, c + 0.5, c + 0.5);
        continue;
      }
      const p = s.ph[i];
      if (p > 0.05) {
        cx.globalAlpha = Math.min(0.75, 0.12 + p / 4);
        cx.fillStyle = P.trail;
        cx.fillRect(x * c + 1, y * c + 1, c - 2, c - 2);
        cx.globalAlpha = 1;
      }
    }

  // Survey grid ticks every 4 cells.
  cx.fillStyle = P.line;
  for (let y = 0; y < H; y += 4) for (let x = 0; x < W; x += 4) cx.fillRect(x * c - 0.5, y * c - 0.5, 1, 1);

  // Base.
  const b = s.base;
  cx.strokeStyle = P.ink;
  cx.lineWidth = 1.5;
  cx.strokeRect((b.x - 1) * c + 0.5, (b.y - 1) * c + 0.5, c * 3 - 1, c * 3 - 1);
  cx.fillStyle = P.ink;
  cx.font = `500 ${Math.max(8, c * 0.42)}px "IBM Plex Mono", monospace`;
  cx.textAlign = 'center';
  cx.fillText('BASE', (b.x + 0.5) * c, (b.y + 0.5) * c + c * 0.15);

  // Deposits the fleet has seen.
  for (const d of s.deposits) {
    if (!d.seen) continue;
    const px = (d.x + 0.5) * c;
    const py = (d.y + 0.5) * c;
    cx.strokeStyle = P.ore;
    cx.globalAlpha = d.amt > 0 ? 0.35 : 0.15;
    cx.setLineDash([3, 4]);
    cx.lineWidth = 1;
    cx.beginPath();
    cx.arc(px, py, (d.r + 0.9) * c, 0, TAU);
    cx.stroke();
    cx.setLineDash([]);
    cx.globalAlpha = 1;
    const n = Math.ceil((d.amt / d.amt0) * d.dots.length);
    cx.fillStyle = P.ore;
    for (let k = 0; k < n; k++) {
      const [ox, oy] = d.dots[k];
      cx.fillRect(px + ox * c - c * 0.14, py + oy * c - c * 0.14, c * 0.28, c * 0.28);
    }
    cx.fillStyle = d.amt > 0 ? P.ink : P.mute;
    cx.font = `500 ${Math.max(9, c * 0.46)}px "IBM Plex Mono", monospace`;
    cx.fillText(d.amt > 0 ? String(d.amt) : 'empty', px, py - (d.r + 1.1) * c);
  }

  // Radio broadcasts that reached someone new: a ring out to the radio range, fading.
  for (const p of s.pings) {
    const age = (s.tick - p.t) / PING_TICKS;
    cx.strokeStyle = P.radio;
    cx.globalAlpha = 0.55 * (1 - age);
    cx.lineWidth = 1.5;
    cx.beginPath();
    cx.arc((p.x + 0.5) * c, (p.y + 0.5) * c, s.cfg.range * c * (0.35 + 0.65 * age), 0, TAU);
    cx.stroke();
  }
  cx.globalAlpha = 1;

  // Agents.
  for (const a of s.agents) {
    a.rx += (a.x - a.rx) * 0.3;
    a.ry += (a.y - a.ry) * 0.3;
    const px = (a.rx + 0.5) * c;
    const py = (a.ry + 0.5) * c;
    if (a.blocked >= 8) {
      cx.strokeStyle = P.danger;
      cx.lineWidth = 2;
      cx.beginPath();
      cx.arc(px, py, c * 0.62, 0, TAU);
      cx.stroke();
    }
    if (a.role === 'scout') {
      const [dx, dy] = DIRS[a.heading];
      cx.save();
      cx.translate(px, py);
      cx.rotate(Math.atan2(dy, dx));
      cx.fillStyle = P.scout;
      cx.beginPath();
      cx.moveTo(c * 0.5, 0);
      cx.lineTo(-c * 0.38, c * 0.36);
      cx.lineTo(-c * 0.38, -c * 0.36);
      cx.closePath();
      cx.fill();
      cx.restore();
    } else {
      cx.fillStyle = a.lead && !a.carry ? P.lead : P.hauler;
      cx.beginPath();
      cx.arc(px, py, c * 0.34, 0, TAU);
      cx.fill();
      if (a.carry) {
        cx.fillStyle = P.ore;
        cx.fillRect(px - c * 0.2, py - c * 0.2, c * 0.4, c * 0.4);
      }
    }
  }

  // Selected agent: ring, vision radius and a line to its target.
  const sel = selectedId != null ? s.byId.get(selectedId) : undefined;
  if (sel) {
    const px = (sel.rx + 0.5) * c;
    const py = (sel.ry + 0.5) * c;
    cx.strokeStyle = P.ink;
    cx.lineWidth = 1.5;
    cx.beginPath();
    cx.arc(px, py, c * 0.7, 0, TAU);
    cx.stroke();
    cx.globalAlpha = 0.5;
    cx.setLineDash([4, 4]);
    cx.beginPath();
    cx.arc(px, py, vision(sel) * c, 0, TAU);
    cx.stroke();
    if (s.cfg.comm === 'radio') {
      cx.strokeStyle = P.radio;
      cx.setLineDash([2, 6]);
      cx.beginPath();
      cx.arc(px, py, s.cfg.range * c, 0, TAU);
      cx.stroke();
      cx.strokeStyle = P.ink;
    }
    cx.setLineDash([]);
    if (sel.target) {
      cx.beginPath();
      cx.moveTo(px, py);
      cx.lineTo((sel.target.x + 0.5) * c, (sel.target.y + 0.5) * c);
      cx.stroke();
    }
    cx.globalAlpha = 1;
  }

  // Storm clock along the bottom edge.
  const frac = 1 - s.tick / s.limit;
  cx.fillStyle = frac < 0.2 ? P.danger : P.line;
  cx.fillRect(0, H * c - 3, W * c * frac, 3);
}
