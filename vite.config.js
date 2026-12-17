import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Root base for Netlify and local dev.
export default defineConfig({
  plugins: [react(), tailwindcss()],
})
