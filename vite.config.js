import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
// Saat build di Vercel, env VERCEL=1 di-set otomatis → base = '/'.
// Saat build di GitHub Pages (atau lokal default), base = '/web-portofolio/'.
const isVercel = process.env.VERCEL === '1'

export default defineConfig({
  base: isVercel ? '/' : '/web-portofolio/',
  plugins: [react(), tailwindcss()],
})
