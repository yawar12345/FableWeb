import { test, expect } from '@playwright/test'
import { login, dragTo, cardIn } from './helpers.mjs'

const STAGES = ['Lead', 'Contacted', 'Proposal', 'Won', 'Lost']

test.describe('Deals board', () => {
  test.beforeEach(async ({ page }) => {
    await login(page)
    await page.goto('/deals')
    await expect(page.getByTestId('column-Lead')).toBeVisible()
  })

  test('shows all five stages in order', async ({ page }) => {
    const headers = page.locator('.column h2')
    await expect(headers).toHaveCount(5)
    for (let i = 0; i < STAGES.length; i++) {
      await expect(headers.nth(i)).toContainText(STAGES[i])
    }
  })

  test('shows seeded deals in their stages, including Website Redesign in Lead', async ({ page }) => {
    await expect(cardIn(page, 'Lead', 'Website Redesign')).toBeVisible()
    await expect(cardIn(page, 'Lead', 'Website Redesign')).toContainText('$4,500')
    await expect(page.getByTestId('column-Lead')).toContainText('1 · $4,500')
    await expect(cardIn(page, 'Contacted', 'SEO Audit')).toBeVisible()
    await expect(cardIn(page, 'Proposal', 'Mobile App Build')).toBeVisible()
    await expect(cardIn(page, 'Won', 'Brand Refresh')).toBeVisible()
    await expect(cardIn(page, 'Lost', 'Legacy Retainer')).toBeVisible()
  })

  test('adds a deal into Lead and persists it', async ({ page }) => {
    await page.getByTestId('deal-add-toggle').click()
    await page.getByTestId('deal-name').fill('New Logo Design')
    await page.getByTestId('deal-value').fill('2500')
    await page.getByTestId('deal-add').click()
    await expect(cardIn(page, 'Lead', 'New Logo Design')).toBeVisible()
    await page.reload()
    await expect(cardIn(page, 'Lead', 'New Logo Design')).toContainText('$2,500')
  })

  test('rejects adding a deal without a name (error)', async ({ page }) => {
    await page.getByTestId('deal-add-toggle').click()
    await page.getByTestId('deal-add').click()
    await expect(page.getByTestId('deal-error')).toHaveText('Deal name is required.')
  })

  test('edits a deal name and value and persists it', async ({ page }) => {
    await page.getByTestId('deal-add-toggle').click()
    await page.getByTestId('deal-name').fill('Rename Me')
    await page.getByTestId('deal-add').click()
    await expect(cardIn(page, 'Lead', 'Rename Me')).toBeVisible()

    await cardIn(page, 'Lead', 'Rename Me').getByRole('button', { name: 'Edit Rename Me' }).click()
    await page.getByTestId('deal-name').fill('Renamed Deal')
    await page.getByTestId('deal-value').fill('750')
    await page.getByTestId('deal-add').click()

    await expect(cardIn(page, 'Lead', 'Renamed Deal')).toContainText('$750')
    await page.reload()
    await expect(cardIn(page, 'Lead', 'Renamed Deal')).toContainText('$750')
    await expect(cardIn(page, 'Lead', 'Rename Me')).toHaveCount(0)
  })

  test('drags Website Redesign from Lead to Contacted and persists it', async ({ page }) => {
    await dragTo(page, cardIn(page, 'Lead', 'Website Redesign'), page.getByTestId('column-Contacted'))
    await expect(cardIn(page, 'Contacted', 'Website Redesign')).toBeVisible()
    await expect(cardIn(page, 'Lead', 'Website Redesign')).toHaveCount(0)

    // Reload proves the stage change reached the database.
    await page.reload()
    await expect(cardIn(page, 'Contacted', 'Website Redesign')).toBeVisible()
    await expect(cardIn(page, 'Lead', 'Website Redesign')).toHaveCount(0)
  })

  test('drags a deal across multiple stages and persists the final stage', async ({ page }) => {
    await page.getByTestId('deal-add-toggle').click()
    await page.getByTestId('deal-name').fill('Multi Hop Deal')
    await page.getByTestId('deal-add').click()
    await expect(cardIn(page, 'Lead', 'Multi Hop Deal')).toBeVisible()

    await dragTo(page, cardIn(page, 'Lead', 'Multi Hop Deal'), page.getByTestId('column-Proposal'))
    await expect(cardIn(page, 'Proposal', 'Multi Hop Deal')).toBeVisible()
    await dragTo(page, cardIn(page, 'Proposal', 'Multi Hop Deal'), page.getByTestId('column-Won'))
    await expect(cardIn(page, 'Won', 'Multi Hop Deal')).toBeVisible()

    await page.reload()
    await expect(cardIn(page, 'Won', 'Multi Hop Deal')).toBeVisible()
  })

  test('dropping a deal on its own column is a harmless no-op (edge)', async ({ page }) => {
    await dragTo(page, cardIn(page, 'Won', 'Brand Refresh'), page.getByTestId('column-Won'))
    await expect(cardIn(page, 'Won', 'Brand Refresh')).toBeVisible()
    await expect(page.getByTestId('deal-error')).toHaveCount(0)
    await page.reload()
    await expect(cardIn(page, 'Won', 'Brand Refresh')).toBeVisible()
  })

  test('deletes a deal and persists the deletion', async ({ page }) => {
    await page.getByTestId('deal-add-toggle').click()
    await page.getByTestId('deal-name').fill('Doomed Deal')
    await page.getByTestId('deal-add').click()
    await expect(cardIn(page, 'Lead', 'Doomed Deal')).toBeVisible()

    await cardIn(page, 'Lead', 'Doomed Deal').getByRole('button', { name: 'Delete Doomed Deal' }).click()
    await expect(cardIn(page, 'Lead', 'Doomed Deal')).toHaveCount(0)
    await page.reload()
    await expect(cardIn(page, 'Lead', 'Doomed Deal')).toHaveCount(0)
  })
})
