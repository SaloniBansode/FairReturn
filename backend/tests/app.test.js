import { afterEach, describe, expect, it, vi } from 'vitest'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { errorHandler } from '../src/middleware/errorHandler.js'

const app = createApp()

afterEach(() => {
  vi.restoreAllMocks()
})

describe('FairReturn API foundation', () => {
  it('returns a clear health status', async () => {
    const response = await request(app).get('/api/health')

    expect(response.status).toBe(200)
    expect(response.body).toMatchObject({
      success: true,
      data: {
        status: 'ok',
        service: 'FairReturn API',
        database: { status: expect.any(String) },
      },
    })
    expect(response.body.data.timestamp).toBeTruthy()
  })

  it('returns safe 404 responses for unknown routes', async () => {
    const response = await request(app).get('/api/does-not-exist')

    expect(response.status).toBe(404)
    expect(response.body).toMatchObject({
      success: false,
      error: { message: 'Route GET /api/does-not-exist not found' },
    })
  })

  it('rejects invalid authentication payloads before service handling', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: '',
      email: 'not-an-email',
      password: 'short',
    })

    expect(response.status).toBe(400)
    expect(response.body.success).toBe(false)
    expect(response.body.error.message).toBe('Request validation failed')
    expect(response.body.error.details.length).toBeGreaterThan(0)
  })

  it('returns 501 for password recovery that is not implemented', async () => {
    const response = await request(app).post('/api/auth/forgot-password').send({
      email: 'preview@example.test',
    })

    expect(response.status).toBe(501)
    expect(response.body).toMatchObject({
      success: false,
      error: { message: 'Password recovery email delivery is not implemented yet' },
    })
  })

  it('keeps auth routes available and protects all sensitive route groups', async () => {
    const routes = [
      ['POST', '/api/auth/register', { name: '', email: 'bad', password: 'x' }, 400],
      ['POST', '/api/auth/login', { email: 'bad', password: '' }, 400],
      ['POST', '/api/auth/forgot-password', { email: 'valid@example.test' }, 501],
      ['POST', '/api/auth/logout', undefined, 401],
      ['GET', '/api/auth/me', undefined, 401],
      ['PATCH', '/api/auth/me', { name: 'Updated' }, 401],
      ['GET', '/api/users', undefined, 401],
      ['GET', '/api/users/example-id', undefined, 401],
      ['PATCH', '/api/users/example-id', {}, 401],
      ['GET', '/api/products', undefined, 401],
      ['POST', '/api/products', {}, 401],
      ['GET', '/api/products/example-id', undefined, 401],
      ['PATCH', '/api/products/example-id', {}, 401],
      ['DELETE', '/api/products/example-id', undefined, 401],
      ['GET', '/api/orders', undefined, 401],
      ['POST', '/api/orders', {}, 401],
      ['GET', '/api/orders/example-id', undefined, 401],
      ['GET', '/api/returns', undefined, 401],
      ['POST', '/api/returns', {}, 401],
      ['GET', '/api/returns/example-id', undefined, 401],
      ['POST', '/api/returns/example-id/appeal', {}, 401],
      ['GET', '/api/inspections', undefined, 401],
      ['POST', '/api/inspections', {}, 401],
      ['GET', '/api/inspections/example-id', undefined, 401],
      ['POST', '/api/inspections/example-id/report', {}, 401],
      ['GET', '/api/appeals', undefined, 401],
      ['POST', '/api/appeals', {}, 401],
      ['GET', '/api/appeals/example-id', undefined, 401],
      ['GET', '/api/notifications', undefined, 401],
      ['PATCH', '/api/notifications/example-id/read', undefined, 401],
      ['GET', '/api/reports/summary', undefined, 401],
      ['GET', '/api/reports/returns', undefined, 401],
      ['GET', '/api/admin/overview', undefined, 401],
      ['GET', '/api/admin/audit-logs', undefined, 401],
      ['PATCH', '/api/admin/users/example-id/role', {}, 401],
    ]

    for (const [method, path, body, expectedStatus] of routes) {
      let routeRequest = request(app)[method.toLowerCase()](path)
      if (body) routeRequest = routeRequest.send(body)

      const response = await routeRequest
      expect(response.status, `${method} ${path}`).toBe(expectedStatus)
      expect(response.body.success, `${method} ${path}`).toBe(expectedStatus < 400)
    }
  })

  it('rejects malformed JSON safely', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email":')

    expect(response.status).toBe(400)
    expect(response.body).toMatchObject({
      success: false,
      error: { message: 'Malformed JSON request body' },
    })
  })

  it('allows configured CORS origins and rejects unknown origins', async () => {
    const allowed = await request(app)
      .get('/api/health')
      .set('Origin', 'http://localhost:5173')
    const rejected = await request(app)
      .get('/api/health')
      .set('Origin', 'https://untrusted.example')

    expect(allowed.status).toBe(200)
    expect(allowed.headers['access-control-allow-origin']).toBe('http://localhost:5173')
    expect(rejected.status).toBe(403)
    expect(rejected.body).toMatchObject({
      success: false,
      error: { message: 'Origin not allowed' },
    })
  })

  it('handles CORS preflight and includes secure HTTP headers', async () => {
    const preflight = await request(app)
      .options('/api/products')
      .set('Origin', 'http://localhost:5173')
      .set('Access-Control-Request-Method', 'POST')
    const health = await request(app).get('/api/health')

    expect(preflight.status).toBe(204)
    expect(preflight.headers['access-control-allow-methods']).toContain('POST')
    expect(health.headers['x-content-type-options']).toBe('nosniff')
    expect(health.headers['x-powered-by']).toBeUndefined()
  })

  it('does not expose internal error messages to clients', () => {
    const response = {
      headersSent: false,
      status(status) {
        this.statusCode = status
        return this
      },
      json(body) {
        this.body = body
        return this
      },
    }

    const logError = vi.spyOn(console, 'error').mockImplementation(() => {})
    errorHandler(new Error('database password leaked'), {}, response, () => {})

    expect(response.statusCode).toBe(500)
    expect(response.body).toEqual({
      success: false,
      error: { message: 'Internal server error' },
    })
    expect(logError).toHaveBeenCalledOnce()
  })
})
