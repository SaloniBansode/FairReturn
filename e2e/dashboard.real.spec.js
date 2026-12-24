import { expect, test } from '@playwright/test'

const apiBaseUrl = process.env.FAIRRETURN_E2E_API_URL?.replace(/\/+$/, '')
const readOnlyToken = process.env.FAIRRETURN_E2E_READONLY_TOKEN
const localHosts = new Set(['localhost', '127.0.0.1', '::1'])

function isLocalApi(url) {
  return localHosts.has(new URL(url).hostname)
}

test('configured local API health endpoint is available', async ({ request }) => {
  test.skip(!apiBaseUrl, 'Set FAIRRETURN_E2E_API_URL to run real read-only checks')
  test.skip(!isLocalApi(apiBaseUrl), 'Real read-only checks only run against a local nonproduction API')

  const response = await request.get(`${apiBaseUrl}/health`)
  expect(response.status()).toBe(200)
  expect(await response.json()).toMatchObject({
    success: true,
    data: { status: 'ok', service: 'FairReturn API' },
  })
})

test('isolated read-only account can retrieve its live dashboard summary', async ({ request }) => {
  test.skip(!apiBaseUrl, 'Set FAIRRETURN_E2E_API_URL to run real read-only checks')
  test.skip(!isLocalApi(apiBaseUrl), 'Real read-only checks only run against a local nonproduction API')
  test.skip(!readOnlyToken, 'Set FAIRRETURN_E2E_READONLY_TOKEN to use an isolated read-only test account')

  const response = await request.get(`${apiBaseUrl}/dashboard`, {
    headers: { Authorization: `Bearer ${readOnlyToken}` },
  })
  expect(response.status()).toBe(200)
  const body = await response.json()
  expect(['customer', 'seller', 'admin']).toContain(body.data.summary.role)
  expect(body.data.summary.stats).toBeTruthy()
})
