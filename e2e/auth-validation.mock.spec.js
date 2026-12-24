import { expect, test } from '@playwright/test'

async function fillRegistrationForm(page) {
  await page.getByLabel('Full name').fill('Test Customer')
  await page.getByLabel('Email', { exact: true }).fill('customer@example.test')
  await page.getByLabel('Phone number').fill('+1 555 0100')
  await page.getByLabel('Password', { exact: true }).fill('secure-password')
  await page.getByLabel('Confirm password').fill('secure-password')
}

test('registration validation prevents mismatched passwords from reaching the API', async ({ page }) => {
  let registrationRequests = 0
  await page.route('**/api/auth/register', route => {
    registrationRequests += 1
    return route.fulfill({ json: { success: true, data: {} } })
  })
  await page.goto('/register')
  await fillRegistrationForm(page)
  await page.getByLabel('Confirm password').fill('different-password')
  await page.getByRole('button', { name: 'Create account' }).click()

  await expect(page.getByText('Passwords do not match')).toBeVisible()
  expect(registrationRequests).toBe(0)
})

test('registration displays server field validation details', async ({ page }) => {
  await page.route('**/api/auth/register', route => route.fulfill({
    status: 400,
    json: {
      success: false,
      error: {
        message: 'Request validation failed',
        details: [{ path: 'phone', message: 'Enter a valid phone number' }],
      },
    },
  }))
  await page.goto('/register')
  await fillRegistrationForm(page)
  await page.getByRole('button', { name: 'Create account' }).click()

  await expect(page.getByRole('alert')).toHaveText('phone: Enter a valid phone number')
})

test('login explains when the API cannot be reached', async ({ page }) => {
  await page.route('**/api/auth/login', route => route.abort())
  await page.goto('/login')
  await page.getByLabel('Email').fill('customer@example.test')
  await page.getByLabel('Password').fill('secure-password')
  await page.getByRole('button', { name: 'Sign in' }).click()

  await expect(page.getByRole('alert')).toHaveText(
    'Unable to reach the FairReturn service. Check your connection and try again.',
  )
})
