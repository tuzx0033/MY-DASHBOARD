import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // Proxy cho DMS API để tránh lỗi CORS
      '/api/dms': {
        target: 'http://lifesfood.thienhaisoft.com:3580',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/dms/, ''),
        secure: false,
      }
    }
  }
})
