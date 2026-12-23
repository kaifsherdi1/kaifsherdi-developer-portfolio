import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    target: 'es2020',
    // App bundle ~185 kB gzip (React, GSAP, Lenis, Framer Motion). The 3D world is a
    // separate chunk (three.js, ~170 kB gzip) loaded behind the preloader, so its size is expected.
    chunkSizeWarningLimit: 700,
  },
})
