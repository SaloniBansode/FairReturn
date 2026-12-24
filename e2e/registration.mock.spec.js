import { expect, test } from '@playwright/test'

test('direct registration route renders the account form', async ({ page }) => {
  await page.goto('/register')

  await expect(page.getByRole('heading', { name: 'Create your account' })).toBeVisible()
})
