import { existsSync } from 'node:fs'
import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    vueDevTools(),
  ],
  server: {
    proxy: {
      '^/api/(storefront/|auth/customer/)': {
        target: process.env.STOREFRONT_PROXY_TARGET ||
          (existsSync('/.dockerenv') ? 'http://backend:4000' : 'http://localhost:4000'),
        changeOrigin: true,
        rewrite: path => path.slice(4),
      },
    },
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    },
  },
})
