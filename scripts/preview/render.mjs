// Redraws the site's preview image and home-screen icon:
//
//   npm run preview:image
//
// Writes public/preview.png (from card.html) and public/apple-touch-icon.png (from public/icon.svg).
// Needs Chrome, Edge or Chromium; set CHROME to its path if it is not found.

import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = fileURLToPath(new URL('../../', import.meta.url));
const chrome = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].find((p) => p && existsSync(p));
if (!chrome) {
  console.error('preview: no Chrome, Edge or Chromium found. Set CHROME to its path.');
  process.exit(1);
}

const profile = mkdtempSync(join(tmpdir(), 'swarm-preview-'));
const server = await createServer({ root, server: { port: 5198 }, logLevel: 'error' });
await server.listen();
const site = server.resolvedUrls.local[0];

// Chrome runs alongside this process, which has to stay free to serve the page.
const shoot = (path, width, height, file) =>
  new Promise((done, fail) => {
    const p = spawn(chrome, [
      '--headless', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', `--user-data-dir=${profile}`,
      `--window-size=${width},${height}`, '--virtual-time-budget=20000', `--screenshot=${join(root, 'public', file)}`, site + path,
    ], { stdio: 'ignore' });
    p.on('error', fail);
    p.on('exit', (code) => (code ? fail(new Error(`Chrome stopped with code ${code}`)) : done(console.log(`preview: wrote public/${file}`))));
  });

try {
  await shoot('scripts/preview/card.html', 1200, 630, 'preview.png');
  await shoot('scripts/preview/icon.html', 180, 180, 'apple-touch-icon.png');
} finally {
  await server.close();
  rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
