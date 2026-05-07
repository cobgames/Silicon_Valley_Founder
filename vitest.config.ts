import path from 'node:path';
import { defineConfig } from 'vitest/config';

// Vitest config — see ADR-0006.
//
// Runs alongside Vite (no separate alias config needed). The path aliases
// mirror the runtime ones from `vite.config.ts` so tests import the same
// modules application code does.
export default defineConfig({
  resolve: {
    alias: {
      '@sanctuary/api-contract': path.resolve(__dirname, 'packages/api-contract/src/index.ts'),
      '@app': path.resolve(__dirname, 'src/apps'),
      '@shared': path.resolve(__dirname, 'src/shared'),
      '@domain': path.resolve(__dirname, 'src/domain'),
      '@projects': path.resolve(__dirname, 'src/projects'),
      '@content': path.resolve(__dirname, 'src/content'),
      '@core': path.resolve(__dirname, 'src/core'),
      '@': path.resolve(__dirname, 'src'),
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.{test,spec}.{ts,tsx}', 'packages/**/*.{test,spec}.{ts,tsx}'],
    exclude: [
      '**/node_modules/**',
      '**/dist/**',
      'e2e/**',
      'src/apps/admin-api/**',
      'src/apps/mobile-shell/**',
      'tools/image_gen/**',
    ],
    globals: false,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary', 'html'],
      include: [
        'src/domain/**/*.ts',
        'src/core/**/*.ts',
        'src/shared/services/ai/infrastructure/**/*.ts',
        'packages/api-contract/src/**/*.ts',
      ],
      exclude: ['**/*.test.ts', '**/*.spec.ts'],
    },
  },
});
