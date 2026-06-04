import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;

          if (id.includes('react-dom') || id.includes('react-router') || /node_modules[/\\]react[/\\]/.test(id)) {
            return 'vendor-react';
          }

          if (id.includes('@react-three')) {
            return 'vendor-r3f';
          }

          if (id.includes('three-stdlib')) {
            return 'vendor-three-stdlib';
          }

          if (id.includes('maath') || id.includes('@use-gesture') || id.includes('react-use-measure')) {
            return 'vendor-r3f-helpers';
          }

          if (/node_modules[/\\]three[/\\]/.test(id)) {
            return 'vendor-three';
          }

          if (id.includes('framer-motion') || id.includes('motion-') || id.includes('gsap')) {
            return 'vendor-animation';
          }

          if (id.includes('@iconify')) {
            return 'vendor-icons';
          }

          return undefined;
        },
      },
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 3000,
    host: '0.0.0.0',
  },
});
