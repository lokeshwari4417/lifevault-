import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  base: '/',
  build: {
    outDir: 'dist',
    rollupOptions: {
      output: {
        manualChunks(id) {
          const normalized = id.replaceAll('\\', '/');
          if (
            normalized.includes('/node_modules/react/') ||
            normalized.includes('/node_modules/react-dom/')
          ) {
            return 'react-vendor';
          }
          if (normalized.includes('/node_modules/pdfjs-dist/')) {
            return 'pdf-vendor';
          }
          if (normalized.includes('/node_modules/tesseract.js/')) {
            return 'ocr-vendor';
          }
          if (normalized.includes('/node_modules/chart.js/')) {
            return 'charts-vendor';
          }
          if (normalized.includes('/node_modules/lucide-react/')) {
            return 'icons-vendor';
          }
          return undefined;
        },
      },
    },
  },
});
