import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test('overview leads with who needs the coordinator, most urgent first, with no accessibility violations', async ({
  page,
}) => {
  await page.goto('/')
  await expect(page.getByLabel('3 cases need you')).toBeVisible()
  const firstRow = page.getByRole('row').nth(1)
  await expect(firstRow).toContainText('M. Wagner')
  await expect(firstRow).toContainText('2-day gap')
  const results = await new AxeBuilder({ page }).analyze()
  expect(results.violations).toEqual([])
})

test('starting with the most urgent case opens its placement problem', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: /Start with Wagner/ }).click()
  await expect(page).toHaveURL(/\/cases\/wagner\/placement/)
})
