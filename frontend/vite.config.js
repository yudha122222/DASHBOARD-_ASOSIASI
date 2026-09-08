import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Vite configuration for the Fashion BI dashboard frontend.
// In development the API is proxied to the Flask backend (localhost:5000),
// so the React app can call relative API paths (e.g. /api/bundling).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
  },
})
