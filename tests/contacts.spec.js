import { test, expect } from '@playwright/test'
import { login } from './helpers.mjs'

function row(page, name) {
  return page.locator('[data-testid="contact-row"]').filter({ hasText: name })
}

async function addContact(page, { name, email = '', company = '', type = 'Client', notes = '', additionalNotes = '' }) {
  await page.getByTestId('contact-add-toggle').click()
  await page.getByTestId('contact-name').fill(name)
  await page.getByTestId('contact-email').fill(email)
  await page.getByTestId('contact-company').fill(company)
  await page.getByTestId('contact-type').selectOption(type)
  await page.getByTestId('contact-notes').fill(notes)
  await page.getByTestId('contact-additional-notes').fill(additionalNotes)
  await page.getByTestId('contact-save').click()
}

test.describe('Contacts', () => {
  test.beforeEach(async ({ page }) => {
    await login(page)
    await page.goto('/contacts')
  })

  test('shows the seeded contacts', async ({ page }) => {
    await expect(row(page, 'Alice Johnson')).toContainText('Acme Corp')
    await expect(row(page, 'Alice Johnson')).toContainText('Prefers email. Kickoff call done.')
    await expect(row(page, 'Bob Smith')).toContainText('Globex')
    await expect(row(page, 'Carol White')).toContainText('Initech')
  })

  test('adds a contact with notes and persists them', async ({ page }) => {
    await addContact(page, {
      name: 'Note Haver',
      company: 'Jotter Inc',
      notes: 'Invoice net-30. Ask about Q4 retainer.',
    })
    await expect(row(page, 'Note Haver')).toContainText('Invoice net-30. Ask about Q4 retainer.')
    await page.reload()
    await expect(row(page, 'Note Haver')).toContainText('Invoice net-30. Ask about Q4 retainer.')
  })

  test('adds a contact with additional notes and persists them', async ({ page }) => {
    await addContact(page, {
      name: 'Addendum Adder',
      notes: 'primary note',
      additionalNotes: 'Second phone: 555-0142.',
    })
    await expect(row(page, 'Addendum Adder')).toContainText('Second phone: 555-0142.')
    await page.reload()
    await expect(row(page, 'Addendum Adder')).toContainText('primary note')
    await expect(row(page, 'Addendum Adder')).toContainText('Second phone: 555-0142.')
  })

  test('edits a contact\'s additional notes and persists the change', async ({ page }) => {
    await addContact(page, { name: 'Addendum Editor', additionalNotes: 'draft extra' })
    await expect(row(page, 'Addendum Editor')).toContainText('draft extra')

    await row(page, 'Addendum Editor').getByRole('button', { name: 'Edit' }).click()
    await page.getByTestId('contact-additional-notes').fill('final extra')
    await page.getByTestId('contact-save').click()

    await expect(row(page, 'Addendum Editor')).toContainText('final extra')
    await page.reload()
    await expect(row(page, 'Addendum Editor')).toContainText('final extra')
    await expect(row(page, 'Addendum Editor')).not.toContainText('draft extra')
  })

  test('edits a contact\'s notes and persists the change', async ({ page }) => {
    await addContact(page, { name: 'Note Editor', notes: 'first draft note' })
    await expect(row(page, 'Note Editor')).toContainText('first draft note')

    await row(page, 'Note Editor').getByRole('button', { name: 'Edit' }).click()
    await page.getByTestId('contact-notes').fill('final revised note')
    await page.getByTestId('contact-save').click()

    await expect(row(page, 'Note Editor')).toContainText('final revised note')
    await page.reload()
    await expect(row(page, 'Note Editor')).toContainText('final revised note')
    await expect(row(page, 'Note Editor')).not.toContainText('first draft note')
  })

  test('adds a contact and persists it', async ({ page }) => {
    await addContact(page, {
      name: 'Dana Lee',
      email: 'dana@umbrella.io',
      company: 'Umbrella',
      type: 'Prospect',
    })
    await expect(row(page, 'Dana Lee')).toContainText('Umbrella')
    await page.reload()
    await expect(row(page, 'Dana Lee')).toContainText('dana@umbrella.io')
  })

  test('edits a contact and persists the change', async ({ page }) => {
    await addContact(page, { name: 'Edit Target', company: 'Before Inc' })
    await expect(row(page, 'Edit Target')).toBeVisible()

    await row(page, 'Edit Target').getByRole('button', { name: 'Edit' }).click()
    await page.getByTestId('contact-name').fill('Edited Person')
    await page.getByTestId('contact-company').fill('After LLC')
    await page.getByTestId('contact-save').click()

    await expect(row(page, 'Edited Person')).toContainText('After LLC')
    await expect(row(page, 'Edit Target')).toHaveCount(0)
    await page.reload()
    await expect(row(page, 'Edited Person')).toContainText('After LLC')
  })

  test('deletes a contact and persists the deletion', async ({ page }) => {
    await addContact(page, { name: 'Delete Target' })
    await expect(row(page, 'Delete Target')).toBeVisible()

    await row(page, 'Delete Target').getByRole('button', { name: 'Delete' }).click()
    await expect(row(page, 'Delete Target')).toHaveCount(0)
    await page.reload()
    await expect(page.locator('[data-testid="contact-row"]').first()).toBeVisible()
    await expect(row(page, 'Delete Target')).toHaveCount(0)
  })

  test('rejects a contact without a name (error)', async ({ page }) => {
    await expect(row(page, 'Alice Johnson')).toBeVisible() // list finished loading
    const before = await page.locator('[data-testid="contact-row"]').count()
    await page.getByTestId('contact-add-toggle').click()
    await page.getByTestId('contact-company').fill('Nameless Co')
    await page.getByTestId('contact-save').click()
    await expect(page.getByTestId('contact-error')).toHaveText('Name is required.')
    await expect(page.locator('[data-testid="contact-row"]')).toHaveCount(before)
  })

  test('rejects an invalid email address (error)', async ({ page }) => {
    await page.getByTestId('contact-add-toggle').click()
    await page.getByTestId('contact-name').fill('Bad Email Person')
    await page.getByTestId('contact-email').fill('not-an-email')
    await page.getByTestId('contact-save').click()
    await expect(page.getByTestId('contact-error')).toHaveText('Email address is not valid.')
    await expect(row(page, 'Bad Email Person')).toHaveCount(0)
  })

  test('handles special characters in names safely (edge)', async ({ page }) => {
    const tricky = `O'Brien & Söhne <b>bold?</b>`
    await addContact(page, { name: tricky, company: 'Umlaut GmbH' })
    // Rendered as literal text, not HTML.
    await expect(row(page, "O'Brien & Söhne <b>bold?</b>")).toContainText('Umlaut GmbH')
    await expect(page.locator('.contacts-table b')).toHaveCount(0)
  })

  test('handles a very long name (edge)', async ({ page }) => {
    const longName = 'L' + 'o'.repeat(180) + 'ng Name'
    await addContact(page, { name: longName })
    await expect(row(page, longName)).toBeVisible()
    await page.reload()
    await expect(row(page, longName)).toBeVisible()
  })
})
