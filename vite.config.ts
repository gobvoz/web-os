import { defineConfig } from 'vite';

export default defineConfig({
  root: '.',
  base: process.env.NODE_ENV === 'production' ? '/web-os/' : '/',
  server: {
    port: 3000,
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['typescript'],
        },
      },
    },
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
