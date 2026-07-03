import { test, expect } from '@playwright/test'
import { login } from './helpers.mjs'

// Runs after contacts.spec (which adds contacts) and before deals.spec,
// so deal-derived numbers are still exactly the seeded values.
test.describe('Dashboard', () => {
  test.beforeEach(async ({ page }) => {
    await login(page)
    await expect(page).toHaveURL(/\/dashboard$/)
    await expect(page.getByTestId('dashboard')).toBeVisible()
  })

  test('shows pipeline totals computed from seeded deals', async ({ page }) => {
    await expect(page.getByTestId('hero-pipeline')).toHaveText('$23,400')
    await expect(page.getByTestId('hero-won')).toHaveText('$8,500')
    await expect(page.getByTestId('hero-winrate')).toHaveText('20%')
  })

  test('shows stat cards', async ({ page }) => {
    await expect(page.getByTestId('stat-contacts')).toBeVisible()
    await expect(page.getByTestId('stat-deals')).toContainText('3') // Lead + Contacted + Proposal
    await expect(page.getByTestId('stat-deals')).toContainText('1 in proposal')
    await expect(page.getByTestId('stat-pipeline')).toContainText('$23,400')
    await expect(page.getByTestId('stat-won')).toContainText('$8,500')
  })

  test('renders the three charts', async ({ page }) => {
    await expect(page.locator('.chart-card')).toHaveCount(3)
    await expect(page.getByText('Pipeline growth')).toBeVisible()
    await expect(page.getByText('Contact mix')).toBeVisible()
    await expect(page.getByText('Deals by stage')).toBeVisible()
  })
})
