import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { join } from 'node:path'
import { cpSync } from 'node:fs'
export default defineConfig({
  plugins: [
    react(),
    {
      name: 'deck-assets',
      writeBundle(options) {
        cpSync('assets', join(options.dir!, 'assets'), { recursive: true })
      },
    },
  ],
  build: { rollupOptions: { input: ['index.html', 'play.html', 'design/gallery.html'] } },
})
