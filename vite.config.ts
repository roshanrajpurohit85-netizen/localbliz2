import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      rollupOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: 'react-vendor',
                test: /[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/,
                priority: 50,
              },
              {
                name: 'motion-vendor',
                test: /[\\/]node_modules[\\/](motion|motion-dom|motion-utils|framer-motion)[\\/]/,
                priority: 40,
              },
              {
                name: 'three-vendor',
                test: /[\\/]node_modules[\\/]three[\\/]/,
                priority: 30,
              },
              {
                name: 'charts-vendor',
                test: /[\\/]node_modules[\\/](recharts|d3-)/,
                priority: 30,
              },
              {
                name: 'pdf-vendor',
                test: /[\\/]node_modules[\\/]jspdf[\\/]/,
                priority: 30,
              },
              {
                name: 'firebase-vendor',
                test: /[\\/]node_modules[\\/]firebase[\\/]/,
                priority: 30,
              },
              {
                name: 'maps-vendor',
                test: /[\\/]node_modules[\\/]@vis\.gl[\\/]react-google-maps[\\/]/,
                priority: 30,
              },
              {
                name: 'motion-scene',
                test: /[\\/]src[\\/]components[\\/]motion[\\/]/,
                includeDependenciesRecursively: false,
                priority: 20,
              },
              {
                name: 'charts-scene',
                test: /[\\/]src[\\/]components[\\/]charts[\\/]/,
                includeDependenciesRecursively: false,
                priority: 20,
              },
            ],
          },
        },
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
