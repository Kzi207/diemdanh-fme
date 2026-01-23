import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
    allowedHosts: ['dd.kzii.site']
  },
  build: {
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true, // Xóa console.log trong production
        drop_debugger: true
      }
    },
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          'ui-vendor': ['lucide-react', 'recharts'],
          'utils-vendor': ['jspdf', 'qrcode', 'jsqr', 'xlsx', 'jszip']
        }
      }
    },
    chunkSizeWarningLimit: 1000,
    sourcemap: false // Tắt sourcemap để giảm size
  }
});