import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: './',
  server: { port: 5173 },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    // The simulation tests run whole missions; GitHub's runners are several times slower than a desktop.
    testTimeout: 30_000,
  },
});
