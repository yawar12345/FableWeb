import { expect } from '@playwright/test'

export const TEST_EMAIL = process.env.TEST_EMAIL
export const TEST_PASSWORD = process.env.TEST_PASSWORD

export async function login(page, email = TEST_EMAIL, password = TEST_PASSWORD) {
  await page.goto('/login')
  await page.getByTestId('email').fill(email)
  await page.getByTestId('password').fill(password)
  await page.getByTestId('auth-submit').click()
  await expect(page.getByTestId('nav')).toBeVisible()
}

// HTML5 drag-and-drop via dispatched events with a shared DataTransfer.
// More deterministic than mouse simulation for native draggable elements.
export async function dragTo(page, source, target) {
  const dataTransfer = await page.evaluateHandle(() => new DataTransfer())
  await source.dispatchEvent('dragstart', { dataTransfer })
  await target.dispatchEvent('dragover', { dataTransfer })
  await target.dispatchEvent('drop', { dataTransfer })
  await source.dispatchEvent('dragend', { dataTransfer })
}

export function cardIn(page, stage, name) {
  return page
    .getByTestId(`column-${stage}`)
    .locator('[data-testid="deal-card"]')
    .filter({ hasText: name })
}
