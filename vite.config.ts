import { defineConfig } from 'vite';
import fs from 'fs';
import path from 'path';

export default defineConfig({
  root: '.',
  base: process.env.NODE_ENV === 'production' ? '/web-os/' : '/',
  server: {
    port: 3000,
  },
  // Treat .tar.gz and .tar as static assets, don't transform them
  assetsInclude: ['**/*.tar.gz', '**/*.tar'],
  plugins: [
    {
      name: 'serve-tar-gz',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (req.url?.endsWith('.tar.gz') || req.url?.endsWith('.tar')) {
            const filePath = path.join(process.cwd(), 'public', req.url);
            if (fs.existsSync(filePath)) {
              const contentType = req.url.endsWith('.tar.gz')
                ? 'application/gzip'
                : 'application/x-tar';
              res.setHeader('Content-Type', contentType);
              res.setHeader('Content-Length', fs.statSync(filePath).size.toString());
              fs.createReadStream(filePath).pipe(res);
              return;
            }
          }
          next();
        });
      },
    },
  ],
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
