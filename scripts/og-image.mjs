// Renders the social preview (public/og.png, 1200×630) from the built overview.
// Run with `npm run og`, which builds first. The overview is laid out at its
// 1440px design width and scaled down, so the image matches the real screen.
import { chromium } from '@playwright/test'
import { preview } from 'vite'

const WIDTH = 1200
const HEIGHT = 630
const DESIGN_WIDTH = 1440
const scale = WIDTH / DESIGN_WIDTH

const server = await preview({ preview: { port: 4175, strictPort: true }, logLevel: 'warn' })
const browser = await chromium.launch()
try {
  const page = await browser.newPage({
    viewport: { width: DESIGN_WIDTH, height: Math.round(HEIGHT / scale) },
    deviceScaleFactor: scale,
    reducedMotion: 'reduce',
  })
  // The preview shows the product, not the first-visit intro card.
  await page.addInitScript(() => localStorage.setItem('onward-intro-dismissed', '1'))
  await page.goto('http://localhost:4175/')
  await page.getByLabel(/cases need you/).waitFor()
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: 'public/og.png' })
  console.log(`Saved public/og.png (${WIDTH}×${HEIGHT})`)
} finally {
  await browser.close()
  await server.close()
}
