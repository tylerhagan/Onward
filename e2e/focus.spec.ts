import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test('focus mode: decide every field by keyboard, then approve and move to the next case', async ({ page }) => {
  await page.goto('/cases/muster')
  await expect(page.getByRole('heading', { level: 1, name: /H\. Muster/ })).toBeVisible()

  const approve = page.getByRole('button', { name: /Approve and next/ })
  const status = page.getByRole('status')
  const source = page.getByRole('complementary', { name: 'Source' })

  // Locked, with the reason shown.
  await expect(approve).toBeDisabled()
  await expect(page.getByText('Field decisions · 0 of 3 decided')).toBeVisible()
  await expect(page.getByText('Next case: E. Schmidt, page 3 unreadable')).toBeVisible()
  await expect(new AxeBuilder({ page }).analyze().then((r) => r.violations)).resolves.toEqual([])

  // Enter before everything is decided explains instead of approving.
  await page.keyboard.press('Enter')
  await expect(status).toHaveText('3 decisions left. Next: Discharge date.')
  await expect(page).toHaveURL(/\/cases\/muster$/)

  // 1: accept the suggested discharge date. The source follows to the next field.
  await page.keyboard.press('1')
  await expect(status).toContainText('Discharge date: Accepted 22.12.2026. 2 decisions left.')
  await expect(page.getByText('Decided · 22.12.')).toBeVisible()
  await expect(source).toContainText('Kurze Strecken selbstständig am Rollator')

  // 4: use the other mobility reading.
  await page.keyboard.press('4')
  await expect(status).toContainText('Mobility: Using With assistance. 1 decision left.')

  // D: defer equipment. Deferred is still open, so approval stays locked.
  await page.keyboard.press('d')
  await expect(status).toContainText('Still open. 1 decision left.')
  await expect(page.getByText('Deferred · 16:00')).toBeVisible()
  await expect(approve).toBeDisabled()

  // A: add a value. Typing in the field must not trigger shortcuts.
  await page.keyboard.press('a')
  const input = page.getByLabel('Add equipment needs')
  await expect(input).toBeFocused()
  await input.pressSequentially('Wheelchair, 4 days')
  await page.keyboard.press('Enter')
  await expect(status).toContainText('Equipment needs: Added Wheelchair, 4 days. All decided.')
  await expect(page.getByText('All decided.', { exact: true })).toBeVisible()
  await expect(approve).toBeEnabled()
  await expect(approve).toBeFocused()

  // Enter approves and moves on to the next case with open decisions.
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/cases\/schmidt$/)
  await expect(page.getByRole('heading', { level: 1, name: /E\. Schmidt/ })).toBeVisible()
  await expect(page.getByRole('link', { name: /H\. Muster/ })).toContainText('Ready')
})

test('focus mode fits 1440×960 without scrolling, as board 03 does', async ({ page }) => {
  await page.goto('/cases/muster')
  await expect(page.getByRole('heading', { level: 1, name: /H\. Muster/ })).toBeVisible()
  await page.keyboard.press('1')
  await expect(page.getByText('Decided · 22.12.')).toBeVisible()

  const overflow = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)
  expect(overflow).toBeLessThanOrEqual(0)
  await expect(page.getByRole('button', { name: /Approve and next/ })).toBeInViewport({ ratio: 1 })

  // The footer sentence stays on one line.
  const reason = page.locator('#approve-reason')
  const { height, lineHeight } = await reason.evaluate((el) => ({
    height: el.getBoundingClientRect().height,
    lineHeight: parseFloat(getComputedStyle(el).lineHeight),
  }))
  expect(height).toBeLessThanOrEqual(lineHeight + 1)

  // The active field is shown by its fill, not a blue outline.
  const active = page.getByRole('article', { name: 'Mobility' })
  await expect(active).toBeFocused()
  await expect(active).not.toHaveCSS('outline-color', 'rgb(36, 95, 255)')
})

test('focus mode: J and K move through the cases that need you', async ({ page }) => {
  await page.goto('/cases/schmidt')
  await expect(page.getByRole('heading', { level: 1, name: /E\. Schmidt/ })).toBeVisible()
  await expect(new AxeBuilder({ page }).analyze().then((r) => r.violations)).resolves.toEqual([])

  await page.keyboard.press('j')
  await expect(page).toHaveURL(/\/cases\/muster$/)
  await expect(page.getByRole('link', { name: /H\. Muster/ })).toHaveAttribute('aria-current', 'page')

  await page.keyboard.press('j')
  await expect(page.getByRole('status')).toHaveText('This is the last case in the queue.')

  await page.keyboard.press('k')
  await expect(page).toHaveURL(/\/cases\/schmidt$/)

  // Wagner's problem is placement, not fields: K goes to the placement screen.
  await page.keyboard.press('k')
  await expect(page).toHaveURL(/\/cases\/wagner\/placement$/)
})
