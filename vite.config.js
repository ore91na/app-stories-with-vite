import { defineConfig } from 'vite';
import { resolve } from 'path';
import { VitePWA } from 'vite-plugin-pwa';

// https://vitejs.dev/config/
export default defineConfig({
  root: resolve(__dirname, 'src'),
  publicDir: resolve(__dirname, 'src', 'public'),
  build: {
    outDir: resolve(__dirname, 'dist'),
    emptyOutDir: true,
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
  server: {
    proxy: {
      '/nominatim': {
        target: 'https://nominatim.openstreetmap.org',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/nominatim/, ''),
        headers: {
          // Per Nominatim usage policy, identify your application and contact
          'User-Agent': 'starter-project-with-vite/1.0 (contact: youremail@example.com)',
        },
      },
    },
  },
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.png'],
      // Use existing public/manifest.webmanifest to avoid conflicts
      manifest: false,
      strategies: 'injectManifest',
      srcDir: 'scripts',
      filename: 'pwa-sw.js',
      injectRegister: 'auto',
      // Enable PWA in dev so install button appears in the address bar
      devOptions: {
        enabled: true,
        navigateFallback: 'index.html',
      },
    }),
  ],
});
