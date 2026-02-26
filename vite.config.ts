import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
    allowedHosts: ["fme.kzii.site"],
    proxy: {
      '/admin-api': {
        target: 'http://localhost:3004',
        changeOrigin: true,
        secure: false
      },
      '/api': {
        target: 'http://localhost:3004',
        changeOrigin: true,
        secure: false
      }
    }
  },
  preview: {
    port: 5173,
    host: true
  },
  build: {
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true,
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
    sourcemap: false
  }
})