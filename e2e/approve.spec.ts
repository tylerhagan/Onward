import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

/** Makes H. Muster's three decisions in focus mode by keyboard. The mock store lives in the page, so no reloads after this. */
async function decideMusterInFocusMode(page: Page) {
  await page.goto('/cases/muster')
  await expect(page.getByRole('heading', { level: 1, name: /H\. Muster/ })).toBeVisible()
  const status = page.getByRole('status')
  await page.keyboard.press('1') // accept 22.12.
  await expect(status).toContainText('2 decisions left')
  await page.keyboard.press('4') // with assistance
  await expect(status).toContainText('1 decision left')
  await page.keyboard.press('a')
  await page.getByLabel('Add equipment needs').fill('Wheelchair, longer distances')
  await page.keyboard.press('Enter')
  await expect(status).toContainText('All decided')
  // Optional: say why mobility went against the suggestion. One tap, nothing waits on it.
  await page
    .getByRole('group', { name: 'Why the change? Optional' })
    .getByRole('button', { name: 'Ward told me' })
    .click()
  await expect(page.getByRole('button', { name: 'Ward told me' })).toHaveAttribute('aria-pressed', 'true')
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
}

test('final review: reach it from focus mode, untick a provider and send', async ({ page }) => {
  await decideMusterInFocusMode(page)

  // Approve and next moves on; the queue now takes the decided case to its final review.
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/cases\/schmidt$/)
  await page.getByRole('link', { name: /H\. Muster/ }).click()
  await expect(page).toHaveURL(/\/cases\/muster\/approve$/)

  await expect(page.getByRole('heading', { level: 1, name: 'Check your 3 decisions.' })).toBeVisible()
  await expect(page.getByText('14 fields extracted: 11 approved as suggested, 3 decided by you.')).toBeVisible()
  const rows = page.getByRole('row')
  await expect(rows.filter({ hasText: 'Discharge date' })).toContainText('22.12.Accepted')
  await expect(rows.filter({ hasText: 'Discharge date' })).toContainText('Note, page 3')
  await expect(rows.filter({ hasText: 'Mobility' })).toContainText('With assistanceChanged · Ward told me')
  await expect(rows.filter({ hasText: 'Equipment needs' })).toContainText('Wheelchair, longer distancesAdded')

  // Fits the board's frame, and axe is clean.
  const overflow = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)
  expect(overflow).toBeLessThanOrEqual(0)
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])

  // The approved-as-suggested fields can be shown.
  await page.getByRole('button', { name: 'Show all 11' }).click()
  await expect(page.getByText('Pertrochanteric femur fracture, left · surgery 09.12.')).toBeVisible()

  // Recipients: the late provider is left out by default, with the reason.
  const panel = page.getByRole('region', { name: 'Recipients' })
  await expect(panel.getByRole('heading', { name: '3 of 4 matching providers' })).toBeVisible()
  await expect(panel.getByRole('checkbox', { name: /Klinik Waldblick/ })).not.toBeChecked()
  await expect(panel.getByText('Starts a day after discharge, left out')).toBeVisible()
  await expect(panel.getByRole('listitem').filter({ hasText: 'Diagnosis' })).toBeVisible()
  await expect(panel.getByText('Not shared: the full letter and contact details')).toBeVisible()

  // Unticking updates the count and the button.
  await panel.getByRole('checkbox', { name: /Reha Lindenhof/ }).uncheck()
  await expect(panel.getByRole('heading', { name: '2 of 4 matching providers' })).toBeVisible()
  await panel.getByRole('button', { name: 'Send referral to 2 providers' }).click()

  await expect(panel.getByRole('heading', { name: 'Referral sent to 2 providers.' })).toBeFocused()
  await expect(panel.getByText('You can withdraw it until a provider replies.')).toBeVisible()
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])

  await panel.getByRole('link', { name: 'Back to the overview' }).click()
  await expect(page).toHaveURL(/\/$/)
  const row = page.getByRole('row').filter({ hasText: 'H. Muster' })
  await expect(row).toContainText('Sent to 2 providers')
  await expect(page.getByLabel('2 cases need you')).toBeVisible()
})

test('final review: nothing to send at 0 providers, with the reason', async ({ page }) => {
  await decideMusterInFocusMode(page)
  await page.keyboard.press('Enter')
  await page.getByRole('link', { name: /H\. Muster/ }).click()
  const panel = page.getByRole('region', { name: 'Recipients' })
  for (const name of [/Rehaklinik am See/, /Geriatriezentrum Nord/, /Reha Lindenhof/])
    await panel.getByRole('checkbox', { name }).uncheck()
  const send = panel.getByRole('button', { name: 'Send referral to 0 providers' })
  await expect(send).toBeDisabled()
  await expect(send).toHaveAccessibleDescription('Tick at least one provider to send.')
})

test('final review: opened with decisions still open, it shows why and links back to focus mode', async ({ page }) => {
  await page.goto('/cases/muster/approve')
  await expect(page.getByRole('heading', { level: 1, name: '3 decisions still open.' })).toBeVisible()
  const panel = page.getByRole('region', { name: 'Recipients' })
  await expect(panel.getByText('Sending is locked. Decide the 3 open fields first.')).toBeVisible()
  await expect(panel.getByRole('button', { name: /Send referral/ })).toHaveCount(0)
  const overflow = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)
  expect(overflow).toBeLessThanOrEqual(0)
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  await panel.getByRole('link', { name: 'Back to focus mode' }).click()
  await expect(page).toHaveURL(/\/cases\/muster$/)
})

test('an override reason is logged as yours, apart from what the agent did', async ({ page }) => {
  await decideMusterInFocusMode(page)
  await page.getByRole('link', { name: 'Agent', exact: true }).click()
  // The summary line counts only the agent's own entries.
  await expect(page.getByText(/Latest: 14:05, the agent ranked 4 options/)).toBeVisible()
  await page.getByRole('button', { name: 'Open the audit log' }).click()
  const log = page.getByRole('dialog', { name: 'Audit log' })
  await expect(log).toContainText('12 agent entries, plus the reasons you gave.')
  const mine = log.getByRole('row').nth(1)
  await expect(mine).toContainText('You')
  await expect(mine).toContainText('Changed H. Muster’s mobility to With assistance. Reason: ward told me.')
  await expect(mine).toContainText('Your decision')
  await expect(mine).not.toContainText('On its own')
  await expect(log.getByRole('row').nth(2)).toContainText('Agent')
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
})
