import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

const screens = [
  '/',
  '/timeline',
  '/agent',
  '/cases/muster',
  '/cases/muster/review',
  '/cases/muster/approve',
  '/cases/wagner/placement',
]

test.describe('design notes on', () => {
  test.use({ viewport: { width: 1280, height: 800 } })

  for (const route of screens) {
    test(`${route}: up to three ink markers, each opens its note, axe clean, still fits`, async ({ page }) => {
      await page.goto(route)
      await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
      const markers = page.getByRole('button', { name: /^Design note \d/ })
      await expect(markers).toHaveCount(0)

      await page.getByRole('button', { name: 'Design notes' }).click()
      await expect(page.getByRole('button', { name: 'Design notes' })).toHaveAttribute('aria-pressed', 'true')
      const n = await markers.count()
      expect(n).toBeGreaterThan(0)
      expect(n).toBeLessThanOrEqual(3)

      // Keyboard reachable: focus the first marker and open it with Enter.
      await markers.first().focus()
      await page.keyboard.press('Enter')
      const note = page.getByRole('dialog', { name: 'Design note 1' })
      await expect(note).toBeVisible()
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
      await page.keyboard.press('Escape')
      await expect(note).toHaveCount(0)

      const overflow = await page.evaluate(() => ({
        y: document.documentElement.scrollHeight - window.innerHeight,
        x: document.documentElement.scrollWidth - window.innerWidth,
      }))
      expect(overflow).toEqual({ y: 0, x: 0 })
    })
  }
})

test('Design notes have no keyboard shortcut; the header button toggles them', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
  await page.keyboard.press('n')
  await expect(page.getByRole('button', { name: /^Design note 1/ })).toHaveCount(0)
  const toggle = page.getByRole('button', { name: 'Design notes' })
  await expect(toggle).not.toHaveAttribute('aria-keyshortcuts')
  await toggle.click()
  await expect(page.getByRole('button', { name: /^Design note 1/ })).toBeVisible()
  await toggle.click()
  await expect(page.getByRole('button', { name: /^Design note 1/ })).toHaveCount(0)
})

test('a case with a failed page swaps in the failure note, still at most three', async ({ page }) => {
  const failure = /^Design note \d: A failure never fails the case$/
  for (const [route, n] of [
    ['/cases/schmidt/review', 1],
    ['/cases/schmidt', 3],
  ] as const) {
    await page.goto(route)
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
    await page.getByRole('button', { name: 'Design notes' }).click()
    const markers = page.getByRole('button', { name: /^Design note \d/ })
    await expect(page.getByRole('button', { name: failure })).toHaveAccessibleName(
      `Design note ${n}: A failure never fails the case`,
    )
    expect(await markers.count()).toBeLessThanOrEqual(3)
    await page.getByRole('button', { name: failure }).click()
    await expect(page.getByRole('dialog', { name: `Design note ${n}` })).toContainText(
      'An unreadable page holds only the fields that depend on it.',
    )
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  }
  // A case without one keeps the usual note.
  await page.goto('/cases/muster')
  await page.getByRole('button', { name: 'Design notes' }).click()
  await expect(page.getByRole('button', { name: 'Design note 3: Deferring keeps sending locked' })).toBeVisible()
})
