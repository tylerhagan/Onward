/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/**
 * Social previews need absolute URLs. SITE_URL wins if set; on Vercel the
 * production domain is used; locally the links stay relative.
 */
const siteUrl = (
  process.env.SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '')
).replace(/\/$/, '')

const siteUrlInHtml = (): Plugin => ({
  name: 'site-url-in-html',
  transformIndexHtml: (html) => html.replaceAll('__SITE_URL__', siteUrl),
})

export default defineConfig({
  plugins: [react(), tailwindcss(), siteUrlInHtml()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
  },
})
