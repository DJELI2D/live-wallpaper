import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  base: '/live-wallpaper/', // We are adding this now for GitHub Pages later!
  plugins: [
    react(),
    tailwindcss(),
  ],
})