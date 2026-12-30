import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  resolve: {
    alias: [
      { find: '$app/env/private', replacement: fileURLToPath(new URL('./src/lib/server/env-stub.ts', import.meta.url)) },
      { find: /^\$lib\/(.*)$/, replacement: fileURLToPath(new URL('./src/lib/$1', import.meta.url)) },
      { find: '$lib', replacement: fileURLToPath(new URL('./src/lib', import.meta.url)) },
    ],
  },
  test: { environment: 'node', include: ['src/**/__tests__/**/*.test.ts'] },
});
