import { defineConfig } from 'vite'

export default defineConfig({
  build: { sourcemap: false },
  preview: { port: 4173, strictPort: true },
})
