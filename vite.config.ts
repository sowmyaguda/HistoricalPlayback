import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // Proxy TITAN API requests to bypass CORS
      '/api/titan': {
        target: 'https://api.missouri-titan.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/titan/, ''),
        secure: true,
      },
      // Proxy Google Cloud Storage requests to bypass CORS
      '/api/gcs': {
        target: 'https://storage.googleapis.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/gcs/, ''),
        secure: true,
      },
      // Proxy radar WMS requests to bypass CORS
      '/api/radar': {
        target: 'https://mesonet.agron.iastate.edu',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/radar/, ''),
        secure: true,
      },
    },
  },
})
