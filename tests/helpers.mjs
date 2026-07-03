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

// HTML5 drag-and-drop, run as one synchronous script inside the page so the
// element references and the shared DataTransfer can't go stale mid-drag.
export async function dragTo(page, source, target) {
  const src = await source.elementHandle()
  const dst = await target.elementHandle()
  await page.evaluate(([srcEl, dstEl]) => {
    const dataTransfer = new DataTransfer()
    const opts = { bubbles: true, cancelable: true, dataTransfer }
    srcEl.dispatchEvent(new DragEvent('dragstart', opts))
    dstEl.dispatchEvent(new DragEvent('dragover', opts))
    dstEl.dispatchEvent(new DragEvent('drop', opts))
    srcEl.dispatchEvent(new DragEvent('dragend', opts))
  }, [src, dst])
  await src.dispose()
  await dst.dispose()
}

export function cardIn(page, stage, name) {
  return page
    .getByTestId(`column-${stage}`)
    .locator('[data-testid="deal-card"]')
    .filter({ hasText: name })
}
