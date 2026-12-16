import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

const components = [
  'Tag',
  'Button',
  'Tile',
  'Step chips',
  'Decision card',
  'Placement option',
  'Source link',
  'Override reason',
  'Permission tag',
]

test('patterns: tokens, every component live with when to use it, and the rules', async ({ page }) => {
  await page.goto('/patterns')
  await expect(page.getByRole('heading', { level: 1, name: 'Patterns.' })).toBeVisible()
  await expect(page).toHaveTitle('Patterns · Onward')
  // Not in the main nav.
  await expect(page.getByRole('navigation').getByRole('link', { name: /Patterns/ })).toHaveCount(0)

  // Tokens come from the stylesheet, not copies.
  const tokens = page.getByRole('region', { name: 'Tokens' })
  for (const r of ['20px', '16px', '12px', '8px']) await expect(tokens).toContainText(r)
  for (const size of ['Hero · 184px. One per screen, at most.', 'Display · 104px', 'Title · 52px', 'Heading · 28px', 'Subheading · 22px', 'Body · 16px', 'Small · 14px', 'Label · 13px', 'Caption · 12px'])
    await expect(tokens).toContainText(size)
  await expect(tokens).toContainText('Needs you')

  for (const name of components) {
    const item = page.getByRole('article', { name, exact: true })
    await expect(item).toBeAttached()
    await expect(item).toContainText('Use ')
    await expect(item).toContainText('Don’t ')
  }
  const tag = page.getByRole('article', { name: 'Tag', exact: true })
  for (const label of ['Check', 'At risk', 'Agent', 'Placed', 'Sent']) await expect(tag.getByText(label, { exact: true })).toBeVisible()
  await expect(page.getByRole('article', { name: 'Step chips' }).getByRole('list', { name: 'Agent progress' })).toBeAttached()
  await expect(page.getByRole('article', { name: 'Permission tag' })).toContainText('On its ownAsks youNever')

  // The decision card is the real one: choosing against the suggestion brings up the reason row.
  const decision = page.getByRole('article', { name: 'Decision card' })
  await decision.getByRole('heading', { name: 'Mobility' }).scrollIntoViewIfNeeded()
  await decision.getByRole('button', { name: /^Use/ }).click()
  await expect(decision.getByRole('group', { name: 'Why the change? Optional' })).toBeVisible()
  await expect(page.getByRole('article', { name: 'Placement option' }).getByRole('heading', { level: 3, name: /Suggested/ })).toBeAttached()
  await expect(page.getByRole('article', { name: 'Source link' }).getByRole('button', { name: /show the passage on page/ })).toBeAttached()
  await expect(page.getByRole('heading', { name: 'Everywhere' })).toBeAttached()

  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
})

test('patterns: reached from the intro card and the 404 page', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('complementary').getByRole('link', { name: 'How it’s built: patterns' }).click()
  await expect(page).toHaveURL(/\/patterns$/)
  await page.goto('/nowhere')
  await page.getByRole('link', { name: 'How it’s built: patterns' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Patterns.' })).toBeVisible()
})
