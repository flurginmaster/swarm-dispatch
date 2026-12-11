// Plays a real run with the game's own simulation and draws one moment of it with the game's own renderer.
import '@fontsource/chakra-petch/700.css';
import '@fontsource/ibm-plex-sans/500.css';
import '@fontsource/ibm-plex-mono/500.css';
import '../../src/styles.css';
import { LEVELS, createSim, levelSeed, step, withDefaults } from '../../src/sim';
import { TerrainLayer, drawMap, readPalette } from '../../src/render/drawMap';
import { fitCamera, toView } from '../../src/render/camera';

// Needle Field at its defaults, on its own seed, while three trails lead to ore.
const MISSION = 'needle-field';
const TICK = 630;
const WIDTH = 770;

const index = LEVELS.findIndex((l) => l.id === MISSION);
const level = LEVELS[index];
const s = createSim(level, withDefaults(level), levelSeed(index));
while (s.tick < TICK && !s.over) step(s);

const canvas = document.querySelector('canvas');
canvas.width = WIDTH;
canvas.height = Math.round((WIDTH * s.grid.h) / s.grid.w);
// The map's labels are drawn on a canvas, which does not wait for fonts by itself.
await document.fonts.load('500 12px "IBM Plex Mono"');
const ctx = canvas.getContext('2d');
const palette = readPalette(canvas);
const terrain = new TerrainLayer();
const view = toView(fitCamera(), canvas.width, canvas.height, s.grid);
// Each draw eases the agents toward their cells, so draw until they have arrived.
for (let i = 0; i < 60; i++) drawMap(ctx, s, view, null, palette, terrain);
