import { test, expect } from '@playwright/test'
import { login, TEST_EMAIL, TEST_PASSWORD } from './helpers.mjs'

test.describe('Auth', () => {
  test('redirects logged-out visitors to the login page', async ({ page }) => {
    await page.goto('/contacts')
    await expect(page).toHaveURL(/\/login$/)
    await expect(page.getByTestId('auth-submit')).toBeVisible()
  })

  test('logs in with valid credentials', async ({ page }) => {
    await login(page)
    await expect(page).toHaveURL(/\/dashboard$/)
    await expect(page.getByTestId('nav-user')).toHaveText(TEST_EMAIL)
  })

  test('rejects a wrong password with an error message', async ({ page }) => {
    await page.goto('/login')
    await page.getByTestId('email').fill(TEST_EMAIL)
    await page.getByTestId('password').fill('wrong-password')
    await page.getByTestId('auth-submit').click()
    await expect(page.getByTestId('auth-error')).toContainText(/invalid/i)
    await expect(page).toHaveURL(/\/login$/)
  })

  test('rejects login for an unknown account', async ({ page }) => {
    await page.goto('/login')
    await page.getByTestId('email').fill('nobody-here-12345@example.com')
    await page.getByTestId('password').fill('whatever123')
    await page.getByTestId('auth-submit').click()
    await expect(page.getByTestId('auth-error')).toBeVisible()
  })

  test('requires an email', async ({ page }) => {
    await page.goto('/login')
    await page.getByTestId('password').fill('somepassword')
    await page.getByTestId('auth-submit').click()
    await expect(page.getByTestId('auth-error')).toHaveText('Email is required.')
  })

  test('signup rejects a password shorter than 6 characters', async ({ page }) => {
    await page.goto('/login')
    await page.getByTestId('auth-toggle').click()
    await page.getByTestId('email').fill('someone@example.com')
    await page.getByTestId('password').fill('12345')
    await page.getByTestId('auth-submit').click()
    await expect(page.getByTestId('auth-error')).toHaveText('Password must be at least 6 characters.')
    await expect(page).toHaveURL(/\/login$/)
  })

  test('signup accepts a password of exactly 6 characters (edge)', async ({ page }) => {
    const email = `yawar.atiq2812+e2e${Date.now()}@gmail.com`
    await page.goto('/login')
    await page.getByTestId('auth-toggle').click()
    await page.getByTestId('email').fill(email)
    await page.getByTestId('password').fill('abc123')
    await page.getByTestId('auth-submit').click()
    // Either auto-logged-in (email confirmation off) or told to confirm (on).
    await expect(page.getByTestId('nav').or(page.getByTestId('auth-notice'))).toBeVisible({ timeout: 15_000 })
  })

  test('signs out and protects routes again', async ({ page }) => {
    await login(page)
    await page.getByTestId('signout').click()
    await expect(page).toHaveURL(/\/login$/)
    await page.goto('/deals')
    await expect(page).toHaveURL(/\/login$/)
  })
})
