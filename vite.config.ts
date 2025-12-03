import { defineConfig } from 'vite';

export default defineConfig({
  root: '.',
  server: {
    port: 3000,
  },
  resolve: {
    alias: {
      '@core': '/core',
      '@ui': '/ui',
      '@fs': '/fs',
      '@apps': '/apps',
      '@sdk': '/sdk',
    },
  },
});
