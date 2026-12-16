import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test('intro card: shows on a first visit, dismisses, stays dismissed and reopens from the Concept tag', async ({
  page,
}) => {
  await page.goto('/')
  const card = page.getByRole('complementary', { name: /Onward is a concept/ })
  await expect(card).toBeVisible()
  await expect(card.getByRole('listitem').getByRole('link')).toHaveCount(3) // the three steps
  await expect(card.getByRole('link', { name: 'How it’s built: patterns' })).toHaveAttribute('href', '/patterns')
  await expect(card.getByRole('link', { name: /Step 1: Wagner’s placement gap/ })).toBeVisible()
  await expect(card.getByRole('link', { name: /Step 2: Simulate the withdrawn offer/ })).toBeVisible()
  await expect(card.getByRole('link', { name: /Step 3: Decide Muster’s three fields and send/ })).toBeVisible()

  // Never over the hero or its "Start with" action.
  const cardBox = await card.boundingBox()
  const startBox = await page.getByRole('link', { name: /Start with/ }).boundingBox()
  expect(cardBox && startBox && cardBox.y > startBox.y + startBox.height).toBe(true)
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])

  await card.getByRole('button', { name: 'Close the introduction' }).click()
  await expect(card).toHaveCount(0)

  await page.reload()
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
  await expect(card).toHaveCount(0)

  // From another screen, the tag brings you back to the overview with the card open and focused.
  await page.goto('/timeline')
  await page.getByRole('button', { name: 'Concept' }).click()
  await expect(page).toHaveURL(/\/$/)
  await expect(card).toBeVisible()
  await expect(card).toBeFocused()
})
