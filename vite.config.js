import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
// Situs di-host di Vercel pada root domain, jadi base = '/'.
export default defineConfig({
  base: '/',
  plugins: [react(), tailwindcss()],
})
