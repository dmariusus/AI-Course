import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: { input: ['index.html', 'ai-class.html', 'auth-callback.html'] },
  },
  server: {
    fs: { allow: ['.'] },
    host: 'localhost',
    strictPort: false,
  },
})
