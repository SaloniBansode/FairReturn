import { expect, test } from '@playwright/test'

const summaryByRole = {
  customer: {
    role: 'customer',
    stats: { activeOrders: 42, openReturns: 3, completedOrders: 11, appeals: 2 },
    recentReturns: [{
      id: 'return-1',
      orderNumber: 'ORD-LIVE-1',
      productName: 'Live catalogue product',
      reason: 'damaged',
      status: 'requested',
      submittedAt: '2026-12-01T10:00:00.000Z',
    }],
    returnTrend: [],
  },
  seller: {
    role: 'seller',
    stats: { totalOrders: 9, returnRequests: 3, underReview: 1, activeProducts: 4 },
    returnTrend: [{ name: 'Jul', returns: 1 }, { name: 'Aug', returns: 2 }],
  },
  admin: {
    role: 'admin',
    stats: { users: 20, products: 16, activeReturns: 3, disputedDecisions: 1 },
    returnTrend: [{ name: 'Jul', returns: 1 }, { name: 'Aug', returns: 2 }],
  },
}

async function mockAuthenticatedDashboard(page, role, summary = summaryByRole[role]) {
  await page.addInitScript(() => {
    sessionStorage.setItem('fairreturn.accessToken', 'mock-token')
  })
  await page.route('**/api/auth/me', route => route.fulfill({
    json: { success: true, data: { user: { _id: 'user-1', name: 'Test User', role } } },
  }))
  await page.route('**/api/dashboard', route => route.fulfill({
    json: { success: true, data: { summary } },
  }))
}

test('customer dashboard renders live summary values and recent returns', async ({ page }) => {
  await mockAuthenticatedDashboard(page, 'customer')
  await page.goto('/customer')

  await expect(page.getByText('42', { exact: true })).toBeVisible()
  await expect(page.getByText('ORD-LIVE-1')).toBeVisible()
  await expect(page.getByText('Live catalogue product')).toBeVisible()
  await expect(page.getByText('FR-1048')).toHaveCount(0)
})

test('seller dashboard renders its metrics and return trend', async ({ page }) => {
  await mockAuthenticatedDashboard(page, 'seller')
  await page.goto('/seller')

  await expect(page.getByText('9', { exact: true })).toBeVisible()
  await expect(page.getByText('Active products').locator('..').getByText('4', { exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Return trends' })).toBeVisible()
})

test('admin dashboard renders platform metrics from its summary', async ({ page }) => {
  await mockAuthenticatedDashboard(page, 'admin')
  await page.goto('/admin')

  await expect(page.getByText('20', { exact: true })).toBeVisible()
  await expect(page.getByText('16', { exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Return activity' })).toBeVisible()
})

test('dashboard failures show an explicit error', async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem('fairreturn.accessToken', 'mock-token')
  })
  await page.route('**/api/auth/me', route => route.fulfill({
    json: { success: true, data: { user: { _id: 'user-1', name: 'Test User', role: 'customer' } } },
  }))
  await page.route('**/api/dashboard', route => route.fulfill({
    status: 503,
    json: { success: false, error: { message: 'Dashboard temporarily unavailable' } },
  }))
  await page.goto('/customer')

  await expect(page.getByRole('alert')).toHaveText('Dashboard temporarily unavailable')
})

test('inspector dashboard is explicitly unavailable', async ({ page }) => {
  await mockAuthenticatedDashboard(page, 'inspector', {})
  await page.goto('/inspector')
  await expect(page.getByRole('status')).toContainText('Inspection assignments and reporting are not implemented yet')
})

test('reports page is explicitly unavailable to administrators', async ({ page }) => {
  await mockAuthenticatedDashboard(page, 'admin', {})
  await page.goto('/reports')
  await expect(page.getByRole('status')).toContainText('Report generation and export are not implemented')
  await expect(page.getByRole('button', { name: /export/i })).toHaveCount(0)
})
