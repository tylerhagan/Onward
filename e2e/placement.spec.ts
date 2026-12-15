import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

async function expectFitsAndClean(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)
  expect(overflow).toBeLessThanOrEqual(0)
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
}

const optionTitles = (page: Page) => page.getByRole('main').getByRole('listitem').getByRole('heading', { level: 3 })

test('placement: the agent ranks four ways to close the gap and marks one Suggested', async ({ page }) => {
  await page.goto('/cases/wagner/placement')
  await expect(page.getByRole('heading', { name: /Wagner leaves Thursday/ })).toBeVisible()

  // Covers discharge day, then fewest moves, then distance; answers from others come last.
  await expect(optionTitles(page)).toHaveText([
    /Option 1: Switch to a rehab free from 17\.12\.\s*Suggested/,
    'Option 2: Bridge with short-term care',
    'Option 3: Search up to 40 km',
    'Option 4: Ask the ward about moving discharge',
  ])
  await expect(page.getByText('Nothing has been sent or booked.', { exact: false })).toBeVisible()
  await expect(page.getByText('Change a discharge date')).toBeVisible()
  await expectFitsAndClean(page)

  // Reviewing shows exactly what approval will do, each step with its permission.
  await page.getByRole('button', { name: /Review referral →/ }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('Send a referral to Cardio-Reha Süd')
  await expect(dialog).toContainText('Decline the 19.12. offer from Herzreha Ost')
  await expect(dialog.getByText('Asks you')).toHaveCount(2)
  await expectFitsAndClean(page)
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
})

test('placement: offer withdrawn, the agent cancels its own drafts and re-ranks', async ({ page }) => {
  await page.goto('/cases/wagner/placement')
  await expect(page.getByText('Tue 15 Dec · 14:06')).toBeVisible()
  const demo = page.getByRole('region', { name: 'Demo controls' })
  await expect(demo).toContainText('Demo, not part of the product')
  await demo.getByRole('button', { name: 'Simulate: offer withdrawn' }).click()

  await expect(page.getByRole('heading', { level: 1, name: 'Wagner’s rehab offer was withdrawn.' })).toBeVisible()
  await expect(
    page.getByText(
      'Cancelled the bridging draft and the question to the ward. Nothing had been sent, so nothing to undo.',
    ),
  ).toBeVisible()
  await expect(page.getByText('Re-checked 12 providers within 30 km and ranked the 2 that fit.')).toBeVisible()
  await expect(page.getByText('Tue 15 Dec · 15:20')).toBeVisible() // the header clock moves with the story
  await expect(page.getByRole('row', { name: /Drafts/ })).toContainText('No longer needed. Nobody was contacted.')
  await expect(optionTitles(page)).toHaveText([
    /Option 1: Cardio-Reha Süd\s*Suggested/,
    'Option 2: Reha am Park',
    'Option 3: Search up to 40 km',
  ])
  await expect(demo).toBeHidden()
  await expectFitsAndClean(page)
})

test('placement: approving an option moves Wagner on in the overview and the timeline', async ({ page }) => {
  await page.goto('/cases/wagner/placement')
  await page.getByRole('button', { name: /Review referral →/ }).click()
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /Approve/ })
    .click()

  await expect(page.getByRole('heading', { level: 1, name: /Wagner has a place from Thursday/ })).toBeVisible()
  await expect(page.getByText('Cardio-Reha Süd confirmed a place from 17.12.', { exact: true })).toBeVisible()
  await expectFitsAndClean(page)

  await page.getByRole('link', { name: 'Overview', exact: true }).click()
  await expect(page.getByLabel('2 cases need you')).toBeVisible()
  await expect(page.getByRole('row').filter({ hasText: 'M. Wagner' })).toContainText('Placed')

  await page.getByRole('link', { name: 'Timeline', exact: true }).click()
  const row = page.getByTestId('row-wagner')
  await expect(row.getByTestId('discharge')).toHaveText('17')
  await expect(page.getByTestId('gap-line')).toHaveCount(0)
  await expect(row.getByTestId('offer')).toHaveCount(0)
})
