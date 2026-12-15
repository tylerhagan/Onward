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

test('deep links load on their own, and the page carries its social preview', async ({ page, request }) => {
  await page.goto('/cases/muster/review')
  await expect(page.getByRole('heading', { name: 'Needs your check' })).toBeVisible()
  await expect(page).toHaveTitle('Full review · H. Muster · Onward')
  await page.getByRole('button', { name: 'Concept' }).focus()
  await expect(page.getByRole('tooltip')).toContainText('Concept by Tyler Hagan · fictional data')

  const image = await page.locator('meta[property="og:image"]').getAttribute('content')
  expect(image).toMatch(/\/og\.png$/)
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image')
  const res = await request.get('/og.png')
  expect(res.status()).toBe(200)
  expect(res.headers()['content-type']).toBe('image/png')
})
