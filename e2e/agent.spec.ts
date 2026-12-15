import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

async function expectFitsAndClean(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)
  expect(overflow).toBeLessThanOrEqual(0)
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
}

test('agent permissions: three columns from AGENT_PERMISSIONS, and the latest logged action', async ({ page }) => {
  await page.goto('/agent')
  await expect(page.getByRole('heading', { level: 1, name: 'What the agent may do.' })).toBeVisible()

  const column = (name: string) => page.getByRole('region', { name })
  await expect(column('On its own').getByRole('listitem')).toHaveCount(5)
  await expect(column('Asks you first').getByRole('listitem')).toHaveCount(5)
  await expect(column('Never').getByRole('listitem')).toHaveCount(4)
  await expect(column('Asks you first')).toContainText(
    'Send a referralYou see recipients and exactly what they’ll receive.',
  )
  await expect(column('Never')).toContainText('Change a discharge dateOnly a doctor can. The agent can ask.')

  await expect(
    page.getByText('Latest: 14:05, the agent ranked 4 options for M. Wagner. It waits for your decision.'),
  ).toBeVisible()
  await expectFitsAndClean(page)

  await page.getByRole('button', { name: 'Open the audit log' }).click()
  const log = page.getByRole('dialog', { name: 'Audit log' })
  await expect(log.getByRole('row')).toHaveCount(13) // header + 12 entries
  const first = log.getByRole('row').nth(1)
  await expect(first).toContainText('14:05')
  await expect(first).toContainText('M. Wagner')
  await expect(first).toContainText('Draft referrals and questions')
  await expect(first).toContainText('On its own')
  await expect(log.getByRole('row').filter({ hasText: '10:20' })).toContainText('Asks you')
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  await page.keyboard.press('Escape')
  await expect(log).toBeHidden()
})

test('the audit log records what the agent did on its own after the offer was withdrawn', async ({ page }) => {
  await page.goto('/cases/wagner/placement')
  await page.getByRole('button', { name: 'Simulate: offer withdrawn' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Wagner’s rehab offer was withdrawn.' })).toBeVisible()

  await page.getByRole('link', { name: 'Agent', exact: true }).click()
  await expect(
    page.getByText(
      'Latest: 15:21, the agent re-checked 12 providers for M. Wagner and ranked 3 options. It waits for your decision.',
    ),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Open the audit log' }).click()
  const log = page.getByRole('dialog', { name: 'Audit log' })
  const cancelled = log.getByRole('row').filter({ hasText: 'Cancelled 2 drafts for M. Wagner. Nothing had been sent.' })
  await expect(cancelled).toContainText('15:20')
  await expect(cancelled).toContainText('On its own')
})
