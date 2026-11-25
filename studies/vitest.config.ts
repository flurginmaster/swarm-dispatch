import { defineConfig } from 'vitest/config';

/** Balance studies: slow, run on demand with `npm run study:diggers`, never part of `npm test`. */
export default defineConfig({
  test: {
    environment: 'node',
    include: ['studies/**/*.study.ts'],
    testTimeout: 3_600_000,
  },
});
