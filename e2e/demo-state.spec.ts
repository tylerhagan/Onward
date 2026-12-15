import { expect, test } from '@playwright/test'

test('a refresh keeps the demo state, and "Reset demo" goes back to the example data', async ({ page }) => {
  await page.goto('/cases/muster')
  await expect(page.getByRole('heading', { level: 1, name: /H\. Muster/ })).toBeVisible()
  await page.keyboard.press('1')
  await expect(page.getByText('Decided · 22.12.')).toBeVisible()

  await page.reload()
  await expect(page.getByText('Decided · 22.12.')).toBeVisible()
  await expect(page.getByText('Field decisions · 1 of 3 decided')).toBeVisible()

  await page.getByRole('button', { name: 'Reset demo' }).click()
  await expect(page).toHaveURL(/\/$/)
  await page.getByRole('link', { name: 'H. Muster' }).click()
  await expect(page.getByText('Field decisions · 0 of 3 decided')).toBeVisible()
  await expect(page.getByText('Decided · 22.12.')).toHaveCount(0)
})
