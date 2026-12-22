import mongoose from 'mongoose'
import jwt from 'jsonwebtoken'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import request from 'supertest'
import { connectDatabase, disconnectDatabase } from '../src/config/database.js'
import { env } from '../src/config/env.js'
import { createApp } from '../src/app.js'
import { User } from '../src/models/index.js'
import { loginUser } from '../src/services/auth.service.js'

const app = createApp()
const testDbName = `fairreturn_auth_test_${process.pid}_${Date.now()}`
let databaseConnected = false
let customer
let customerToken

function localTestUri() {
  const uri = process.env.MONGODB_TEST_URI || env.MONGODB_URI
  if (!uri) throw new Error('Set MONGODB_TEST_URI or MONGODB_URI to a local test MongoDB')

  const hostname = new URL(uri).hostname.replace(/^\[|\]$/g, '')
  if (!['localhost', '127.0.0.1', '::1'].includes(hostname)) {
    throw new Error('Authentication tests only run against a local MongoDB host')
  }

  return uri
}

async function registerAccount(overrides = {}) {
  return request(app).post('/api/auth/register').send({
    name: 'Test Customer',
    email: `customer-${Date.now()}-${Math.random()}@example.test`,
    phone: '+1 555 0100',
    password: 'a-secure-test-password',
    confirmPassword: 'a-secure-test-password',
    role: 'customer',
    ...overrides,
  })
}

beforeAll(async () => {
  await connectDatabase({
    uri: localTestUri(),
    dbName: testDbName,
    serverSelectionTimeoutMS: 3000,
  })
  databaseConnected = true
  await User.init()

  const response = await registerAccount()
  customer = response.body.data.user
  customerToken = response.body.data.token
}, 15000)

afterAll(async () => {
  if (databaseConnected && mongoose.connection.name === testDbName) {
    await mongoose.connection.dropDatabase()
  }
  await disconnectDatabase()
})

describe('Authentication and role authorization', () => {
  it('registers a user with a hashed password and signed JWT', async () => {
    const response = await registerAccount({ role: 'seller' })

    expect(response.status).toBe(201)
    expect(response.body.data.user).toMatchObject({
      name: 'Test Customer',
      role: 'seller',
      isActive: true,
    })
    expect(response.body.data.user).not.toHaveProperty('passwordHash')
    expect(response.body.data.user).not.toHaveProperty('authTokenVersion')
    expect(response.body.data.token).toBeTruthy()
    const persistedUser = await User.findById(response.body.data.user._id).select('+passwordHash')
    expect(persistedUser.passwordHash).not.toBe('a-secure-test-password')
    expect(persistedUser.passwordHash).toMatch(/^\$2[aby]\$/)
  })

  it('rejects duplicate email addresses', async () => {
    const response = await registerAccount({
      email: customer.email.toUpperCase(),
    })

    expect(response.status).toBe(409)
    expect(response.body.error.message).toMatch(/already exists/)
  })

  it('registers an inspector account', async () => {
    const response = await registerAccount({
      email: `inspector-${Date.now()}@example.test`,
      role: 'inspector',
    })

    expect(response.status).toBe(201)
    expect(response.body.data.user.role).toBe('inspector')
    expect(response.body.data.user).not.toHaveProperty('passwordHash')
  })

  it('blocks public admin registration', async () => {
    const response = await registerAccount({
      email: `public-admin-${Date.now()}@example.test`,
      role: 'admin',
    })

    expect(response.status).toBe(403)
    expect(response.body.error.message).toMatch(/administrative bootstrap/)
    expect(await User.countDocuments({ role: 'admin' })).toBe(0)
  })

  it('logs in with a correct password and rejects incorrect credentials generically', async () => {
    const successfulLogin = await request(app).post('/api/auth/login').send({
      email: customer.email,
      password: 'a-secure-test-password',
    })
    const failedLogin = await request(app).post('/api/auth/login').send({
      email: customer.email,
      password: 'incorrect-password',
    })

    expect(successfulLogin.status).toBe(200)
    expect(successfulLogin.body.data.user).not.toHaveProperty('passwordHash')
    expect(jwt.verify(successfulLogin.body.data.token, env.JWT_SECRET, { algorithms: ['HS256'] }).sub)
      .toBe(customer._id)
    expect(failedLogin.status).toBe(401)
    expect(failedLogin.body.error.message).toBe('Invalid email or password')
  })

  it('authenticates /me and excludes password hashes from user responses', async () => {
    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${customerToken}`)

    expect(response.status).toBe(200)
    expect(response.body.data.user._id).toBe(customer._id)
    expect(response.body.data.user).not.toHaveProperty('passwordHash')
    expect(response.body.data.user).not.toHaveProperty('authTokenVersion')
  })

  it('rejects invalid and expired bearer tokens', async () => {
    const invalid = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer not-a-jwt')
    const expiredToken = jwt.sign(
      { sub: customer._id },
      env.JWT_SECRET,
      { algorithm: 'HS256', expiresIn: '-1s' },
    )
    const expired = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${expiredToken}`)

    expect(invalid.status).toBe(401)
    expect(invalid.body.error.message).toBe('Invalid access token')
    expect(expired.status).toBe(401)
    expect(expired.body.error.message).toBe('Access token expired')
  })

  it('enforces role access and protects sensitive API groups', async () => {
    const noToken = await request(app).get('/api/admin/overview')
    const forbiddenCustomer = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${customerToken}`)
    const customerOrders = await request(app)
      .get('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)

    expect(noToken.status).toBe(401)
    expect(forbiddenCustomer.status).toBe(403)
    expect(customerOrders.status).toBe(200)
    expect(customerOrders.body.data.orders).toEqual([])
  })

  it('allows profile changes only for the authenticated user and rejects role escalation', async () => {
    const updated = await request(app)
      .patch('/api/auth/me')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ name: 'Updated Test Customer', phone: '' })
    const roleEscalation = await request(app)
      .patch('/api/auth/me')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ role: 'admin' })

    expect(updated.status).toBe(200)
    expect(updated.body.data.user.name).toBe('Updated Test Customer')
    expect(updated.body.data.user).not.toHaveProperty('passwordHash')
    expect(roleEscalation.status).toBe(400)
  })

  it('does not claim password recovery works without an email provider', async () => {
    const response = await request(app).post('/api/auth/forgot-password').send({
      email: 'person@example.test',
    })

    expect(response.status).toBe(501)
    expect(response.body.error.message).toMatch(/not implemented/)
  })

  it('revokes the signed-out token while allowing a fresh login', async () => {
    const response = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${customerToken}`)

    expect(response.status).toBe(200)
    expect(response.body.data.tokenRevoked).toBe(true)

    const revokedTokenRequest = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${customerToken}`)
    expect(revokedTokenRequest.status).toBe(401)

    const login = await request(app).post('/api/auth/login').send({
      email: customer.email,
      password: 'a-secure-test-password',
    })
    expect(login.status).toBe(200)
    const freshTokenRequest = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${login.body.data.token}`)
    expect(freshTokenRequest.status).toBe(200)
  })
})
