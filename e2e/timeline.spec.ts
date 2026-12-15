import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Locator } from '@playwright/test'

const centreX = async (l: Locator) => {
  const b = await l.boundingBox()
  if (!b) throw new Error('not rendered')
  return b.x + b.width / 2
}

test('timeline shows who leaves when, fits 1440×960 and has no accessibility violations', async ({ page }) => {
  await page.goto('/timeline')
  await expect(page.getByRole('heading', { level: 1, name: 'Who leaves when.' })).toBeVisible()
  await expect(page.getByText('Mon 14 to Wed 23 December · 6 patients')).toBeVisible()
  await expect(page.getByRole('listitem').filter({ hasText: /^H\. Muster/ })).toHaveCount(1)

  const counts = page.locator('dl').first()
  await expect(counts).toContainText('At risk1')
  await expect(counts).toContainText('Needs a decision2')
  await expect(counts).toContainText('On track3')

  await expect(page.getByTestId('row-muster')).toContainText('← since 06.12.')
  await expect(page.getByTestId('row-becker')).not.toContainText('← since')

  const overflow = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)
  expect(overflow).toBeLessThanOrEqual(0)

  const results = await new AxeBuilder({ page }).analyze()
  expect(results.violations).toEqual([])
})

test('needs a decision uses the ink treatment, and the footer stays on one line', async ({ page }) => {
  await page.goto('/timeline')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

  // Blue is for the agent; a decision for the coordinator is ink.
  const tile = page.locator('dl > div').filter({ hasText: 'Needs a decision' })
  await expect(tile).toHaveCSS('background-color', 'rgb(228, 230, 235)')
  await expect(tile).toHaveCSS('color', 'rgb(11, 11, 12)')

  const singleLine = async (l: Locator) =>
    l.evaluate((el) => el.getBoundingClientRect().height <= parseFloat(getComputedStyle(el).lineHeight) + 1)

  const items = page.getByRole('list', { name: 'Key' }).getByRole('listitem')
  await expect(items).toHaveCount(4)
  // One line of 15px text is under 24px tall; a wrapped item would be about twice that.
  for (const item of await items.all())
    expect(await item.evaluate((el) => el.getBoundingClientRect().height)).toBeLessThan(24)
  expect(await singleLine(page.getByTestId('risk-callout'))).toBe(true)

  // Nothing pushed past the edge either.
  const footer = page.locator('footer')
  expect(await footer.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
})

test("timeline draws M. Wagner's 2-day gap from discharge to the offer, and only that one", async ({ page }) => {
  await page.goto('/timeline')
  const row = page.getByTestId('row-wagner')
  const gap = row.getByTestId('gap-line')
  const node = row.getByTestId('discharge')
  const offer = row.getByTestId('offer')

  await expect(page.getByTestId('gap-line')).toHaveCount(1)
  await expect(node).toHaveText('17')
  await expect(offer).toHaveText('19')
  await expect(offer).toHaveCSS('border-style', 'dashed')
  await expect(gap).toHaveCSS('border-top-style', 'dashed')
  await expect(row.getByTestId('status-label')).toHaveText('Offer starts 19.12. · 2-day gap →')

  // The line runs from the centre of the discharge node to the centre of the offer circle.
  const box = await gap.boundingBox()
  if (!box) throw new Error('gap not rendered')
  expect(Math.abs(box.x - (await centreX(node)))).toBeLessThan(2)
  expect(Math.abs(box.x + box.width - (await centreX(offer)))).toBeLessThan(2)

  // Two days apart on the grid: the 19th sits two day-columns after the 17th.
  const day = (await centreX(offer)) - (await centreX(node))
  const muster = page.getByTestId('row-muster').getByTestId('discharge') // 22nd
  const nowak = page.getByTestId('row-nowak').getByTestId('discharge') // 20th
  expect(Math.abs(day - ((await centreX(muster)) - (await centreX(nowak))))).toBeLessThan(2)

  // The footer names the risk with one action.
  await expect(page.getByText('leaves Thursday, but the only offer starts Saturday.')).toBeVisible()
  await page.getByRole('link', { name: 'Find a bridging place →' }).click()
  await expect(page).toHaveURL(/\/cases\/wagner\/placement$/)
})

test("timeline rows link to each case's next action", async ({ page }) => {
  await page.goto('/timeline')
  await page.getByRole('link', { name: /^H\. Muster, 78\./ }).click()
  await expect(page).toHaveURL(/\/cases\/muster$/)
  await page.goto('/timeline')
  await page.getByRole('link', { name: /^M\. Wagner, 71\./ }).click()
  await expect(page).toHaveURL(/\/cases\/wagner\/placement$/)
})
