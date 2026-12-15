import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

async function expectFitsAndClean(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)
  expect(overflow).toBeLessThanOrEqual(0)
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
}

const letter = (page: Page) => page.getByRole('region', { name: /of the letter$/ })
const card = (page: Page, name: string) => page.getByRole('article', { name })

test('full review: a field and its passage point at each other, both ways', async ({ page }) => {
  await page.goto('/cases/muster/review')
  await expect(page.getByRole('heading', { name: 'Needs your check' })).toBeVisible()
  await expectFitsAndClean(page)

  // The first open field is selected, and the letter opens on its suggested passage.
  await expect(card(page, 'Discharge date')).toHaveAttribute('aria-current', 'true')
  await expect(page.getByRole('heading', { name: /page 3 of 4/ })).toBeVisible()
  await expect(letter(page).getByRole('button', { name: /Nach Rücksprache mit der Tochter/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  )

  // Letter to field: clicking a passage selects the field it came from.
  await page.getByRole('button', { name: 'Page 1', exact: true }).click()
  const ward = letter(page).getByRole('button', { name: /Mobility: Mobilisation am Rollator/ })
  await ward.click()
  await expect(ward).toHaveAttribute('aria-pressed', 'true')
  await expect(card(page, 'Mobility')).toHaveAttribute('aria-current', 'true')
  await expect(card(page, 'Discharge date')).not.toHaveAttribute('aria-current', 'true')
  await expect(page.getByRole('status')).toHaveText(/Selected Mobility, from passage \d+\./)

  // Field to letter: selecting a field turns to its page and scrolls its passage into view.
  await page.getByRole('button', { name: 'Care level: show the passage on page 2' }).click()
  await expect(page.getByRole('heading', { name: /page 2 of 4/ })).toBeVisible()
  const careLevel = letter(page).getByRole('button', { name: /Care level: Pflegegrad 3/ })
  await expect(careLevel).toHaveAttribute('aria-pressed', 'true')
  await expect(careLevel).toBeInViewport()

  // Decisions are shared with focus mode.
  await card(page, 'Mobility')
    .getByRole('button', { name: /Use: with assistance/ })
    .click()
  await expect(page.getByText('2 decisions remaining.')).toBeVisible()
  await expect(page.getByRole('heading', { name: /page 1 of 4/ })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Continue to final review →' })).toBeDisabled()
  await page.getByRole('link', { name: 'Focus on the 2' }).click()
  await expect(page).toHaveURL(/\/cases\/muster$/)
  await expect(page.getByText('2 decisions left', { exact: false }).first()).toBeVisible()
})

test('failed page: only its fields wait, and a retry brings them back as ordinary decisions', async ({ page }) => {
  // Schmidt's next action opens the failure.
  await page.goto('/')
  await page
    .getByRole('link', { name: /E\. Schmidt/ })
    .first()
    .click()
  await expect(page).toHaveURL(/\/cases\/schmidt\/review$/)

  await expect(page.getByRole('heading', { level: 1, name: 'Page 3 couldn’t be read.' })).toBeVisible()
  await expect(page.getByRole('row').filter({ hasText: 'Waiting on page 3' })).toHaveCount(4)
  await expect(page.getByText('10 fields are ready.')).toBeVisible()
  await expect(letter(page)).toContainText('Low-quality fax scan.')
  await expectFitsAndClean(page)

  await page.getByRole('button', { name: 'Retry page 3' }).click()
  await expect(page.getByRole('button', { name: 'Reading page 3…' })).toBeDisabled()
  await expect(page.getByText('Agent reading page 3')).toBeVisible()

  await expect(page.getByRole('heading', { name: 'Needs your check' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'On hold' })).toHaveCount(0)
  await expect(card(page, 'Mobility')).toHaveAttribute('aria-current', 'true')
  await expect(card(page, 'Medication changes')).toBeVisible()
  await expect(card(page, 'Care contacts')).toContainText('Missing')
  await expect(page.getByRole('listitem').filter({ hasText: 'Discharge date' })).toContainText('18.12.2026')
  await expect(page.getByText('3 decisions remaining.')).toBeVisible()
  await expect(page.getByText('11 of 14 fields ready.')).toBeVisible()
  await expect(page.getByRole('status').first()).toContainText('Page 3 read.')
  await expect(page.getByText('4 of 4 pages')).toBeVisible() // the Read letter step is done
  await expect(letter(page).getByRole('button', { name: /Physiotherapie/ })).toHaveAttribute('aria-pressed', 'true')
  await expectFitsAndClean(page)
})

test('failed page: going on without it keeps the held fields open for the coordinator', async ({ page }) => {
  await page.goto('/cases/schmidt/review')
  await page.getByRole('button', { name: 'Continue without it' }).click()
  await expect(page.getByRole('heading', { name: 'On hold' })).toBeVisible()
  await expect(card(page, 'Discharge date').getByRole('button', { name: 'Add it yourself' })).toBeVisible()
  await expect(page.getByText('4 decisions remaining.')).toBeVisible()
  await expect(letter(page)).toContainText('You chose to go on without it.')
  await expectFitsAndClean(page)
})
