import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'https://community-project-backend-svr9.onrender.com',
        changeOrigin: true,
      },
    },
  },
})
