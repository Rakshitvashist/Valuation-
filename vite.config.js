import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base './' keeps asset paths relative so the built site works from any
// sub-path (e.g. GitHub Pages). Routing uses HashRouter for the same reason.
export default defineConfig({
  plugins: [react()],
  base: './',
})
