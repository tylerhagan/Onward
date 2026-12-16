import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

/**
 * Every main screen fits one view on a common laptop (1280×800) and on the board size (1440×960):
 * no page scroll in either direction. Panels may scroll inside themselves.
 */
const routes = [
  '/',
  '/timeline',
  '/agent',
  '/cases/muster',
  '/cases/schmidt',
  '/cases/muster/review',
  '/cases/schmidt/review',
  '/cases/muster/approve',
  '/cases/wagner/placement',
  '/nowhere',
]

const viewports = [
  { width: 1280, height: 800 },
  { width: 1440, height: 960 },
]

async function expectNoPageScroll(page: Page) {
  // Let entrance transitions settle (focus mode slides the case card in).
  await page.waitForTimeout(400)
  const overflow = await page.evaluate(() => ({
    y: document.documentElement.scrollHeight - window.innerHeight,
    x: document.documentElement.scrollWidth - window.innerWidth,
  }))
  expect(overflow).toEqual({ y: 0, x: 0 })
}

for (const viewport of viewports) {
  test.describe(`at ${viewport.width}×${viewport.height}`, () => {
    test.use({ viewport })

    for (const route of routes) {
      test(`${route} fits without page scroll`, async ({ page }) => {
        await page.goto(route)
        await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
        await expect(page.getByText('Loading…')).toHaveCount(0)
        await expectNoPageScroll(page)

        if (viewport.width === 1280) {
          expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
        }
        if (route === '/') {
          // "Places by discharge day" and its big count sit on one line with room between them.
          const label = await page.getByTestId('places-label').boundingBox()
          const count = await page.getByTestId('places-count').boundingBox()
          expect(label && count && count.x - (label.x + label.width)).toBeGreaterThanOrEqual(12)
        }
      })
    }

    test('final review with all three decisions made fits', async ({ page }) => {
      await page.goto('/cases/muster')
      await expect(page.getByRole('heading', { level: 1, name: /H\. Muster/ })).toBeVisible()
      const status = page.getByRole('status')
      await page.keyboard.press('1')
      await expect(status).toContainText('2 decisions left')
      await page.keyboard.press('4')
      await expect(status).toContainText('1 decision left')
      await page.keyboard.press('a')
      await page.getByLabel('Add equipment needs').fill('Wheelchair, longer distances')
      await page.keyboard.press('Enter')
      await expect(status).toContainText('All decided')
      await page.getByRole('link', { name: 'Open full review' }).click()
      await page.getByRole('link', { name: /Continue to final review/ }).click()
      await expect(page.getByRole('heading', { level: 1, name: 'Check your 3 decisions.' })).toBeVisible()
      await expectNoPageScroll(page)
      await expect(page.getByRole('button', { name: 'Send referral to 3 providers' })).toBeInViewport()
    })

    test('placement after the offer is withdrawn fits', async ({ page }) => {
      await page.goto('/cases/wagner/placement')
      await page.getByRole('button', { name: 'Simulate: offer withdrawn' }).click()
      await expect(page.getByRole('heading', { name: 'New options' })).toBeVisible()
      await expectNoPageScroll(page)
    })
  })
}
