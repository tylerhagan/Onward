import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test.describe('below 900px wide', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('shows the phone page instead of the app, and copies the link', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await page.goto('/cases/muster')

    await expect(
      page.getByRole('heading', {
        level: 1,
        name: 'An agent that prepares discharge referrals, so coordinators can decide.',
      }),
    ).toBeVisible()
    await expect(page.getByText('The agent proposes, people decide.')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Best on a desktop' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Tyler Hagan, portfolio' })).toHaveAttribute(
      'href',
      'https://tylerhagan.co.uk',
    )
    // No case study yet, so no link to one.
    await expect(page.getByRole('link', { name: 'Read the case study' })).toHaveCount(0)
    await expect(page).toHaveTitle('Onward')

    // The app itself is not rendered: no navigation, no case.
    await expect(page.getByRole('navigation')).toHaveCount(0)
    await expect(page.getByText('H. Muster')).toHaveCount(0)

    // There is no public/demo.mp4 in the repo, so the video slot stays hidden.
    await expect(page.locator('video')).toHaveCount(0)

    await page.getByRole('button', { name: 'Copy link' }).click()
    await expect(page.getByRole('button', { name: 'Link copied' })).toBeVisible()
    await expect(page.getByRole('status')).toHaveText('Paste it into an email or message to yourself.')
    expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/\/cases\/muster$/)

    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  })
})

test('the app returns at 900px wide', async ({ page }) => {
  await page.setViewportSize({ width: 899, height: 800 })
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Best on a desktop' })).toBeVisible()
  await page.setViewportSize({ width: 900, height: 800 })
  await expect(page.getByRole('heading', { name: 'Best on a desktop' })).toHaveCount(0)
  await expect(page.getByRole('navigation')).toBeVisible()
})
