import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  build: {
    // The service worker reads this manifest to pre-cache every lazy-loaded
    // route chunk, stylesheet and static asset for offline navigation.
    manifest: 'asset-manifest.json',
  },
})
