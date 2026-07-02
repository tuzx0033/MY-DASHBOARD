import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  test: {
    // e2e/ là Playwright spec — vitest không được quét (pattern *.spec.js trùng nhau)
    exclude: ['e2e/**', 'node_modules/**'],
  },
  build: {
    rollupOptions: {
      output: {
        // Tách vendor lớn thành chunk riêng: cache lâu dài giữa các lần deploy
        // (đổi code app không làm khách tải lại recharts/react).
        manualChunks: {
          recharts: ['recharts'],
          datepicker: ['react-datepicker'],
        },
      },
    },
  },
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
