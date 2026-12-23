import mongoose from 'mongoose'
import jwt from 'jsonwebtoken'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import request from 'supertest'
import { connectDatabase, disconnectDatabase } from '../src/config/database.js'
import { env } from '../src/config/env.js'
import { createApp } from '../src/app.js'
import { AuditLog, Order, Product, ReturnPolicy, ReturnRequest, User } from '../src/models/index.js'

const app = createApp()
const testDbName = `fairreturn_returns_test_${process.pid}_${Date.now()}`
let databaseConnected = false
let seller
let otherSeller
let customer
let otherCustomer
let inspectorToken
let adminToken
let sellerToken
let otherSellerToken
let customerToken

function localTestUri() {
  const uri = process.env.MONGODB_TEST_URI || env.MONGODB_URI
  if (!uri) throw new Error('Set MONGODB_TEST_URI or MONGODB_URI to a local test MongoDB')

  const hostname = new URL(uri).hostname.replace(/^\[|\]$/g, '')
  if (!['localhost', '127.0.0.1', '::1'].includes(hostname)) {
    throw new Error('Return request tests only run against a local MongoDB host')
  }

  return uri
}

async function createUser(role) {
  const user = await User.create({
    name: `Return Test ${role}`,
    email: `${role}-${Math.random()}@example.test`,
    passwordHash: 'a'.repeat(60),
    role,
  })
  const token = jwt.sign(
    { sub: user.id, authTokenVersion: user.authTokenVersion },
    env.JWT_SECRET,
    { algorithm: 'HS256', expiresIn: '10m' },
  )
  return { user, token }
}

async function createProduct(productSeller = seller) {
  return Product.create({
    name: 'Return Test Product',
    category: 'Return Test',
    SKU: `RETURN-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
    price: 25,
    sellerId: productSeller._id,
    stock: 5,
    status: 'active',
  })
}

async function createOrder(orderCustomer = customer, product, overrides = {}) {
  return Order.create({
    orderNumber: `RET-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
    customerId: orderCustomer._id,
    products: [{ productId: product._id, quantity: 1, unitPrice: product.price }],
    totalAmount: product.price,
    orderStatus: 'delivered',
    purchaseDate: new Date(),
    deliveryDate: new Date(),
    ...overrides,
  })
}

async function requestReturn(order, product, token = customerToken, overrides = {}) {
  return request(app)
    .post('/api/returns')
    .set('Authorization', `Bearer ${token}`)
    .send({
      orderId: String(order._id),
      productId: String(product._id),
      reason: 'damaged',
      description: 'Item arrived damaged',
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
  await Promise.all([
    User.init(),
    Product.init(),
    Order.init(),
    ReturnRequest.init(),
    ReturnPolicy.init(),
    AuditLog.init(),
  ])
  ;({ user: seller, token: sellerToken } = await createUser('seller'))
  ;({ user: otherSeller, token: otherSellerToken } = await createUser('seller'))
  ;({ user: customer, token: customerToken } = await createUser('customer'))
  ;({ user: otherCustomer } = await createUser('customer'))
  ;({ token: inspectorToken } = await createUser('inspector'))
  ;({ token: adminToken } = await createUser('admin'))

  await ReturnPolicy.create({
    sellerId: seller._id,
    category: 'Return Test',
    returnWindowDays: 30,
    policyStatus: 'active',
  })
}, 15000)

afterAll(async () => {
  if (databaseConnected && mongoose.connection.name === testDbName) {
    await mongoose.connection.dropDatabase()
  }
  await disconnectDatabase()
})

describe('Return request management', () => {
  it('creates a return for an owned delivered order item and records an audit event', async () => {
    const product = await createProduct()
    const order = await createOrder(customer, product)
    const response = await requestReturn(order, product)

    expect(response.status).toBe(201)
    expect(response.body.data.returnRequest).toMatchObject({
      orderId: String(order._id),
      customerId: String(customer._id),
      productId: String(product._id),
      reason: 'damaged',
      returnStatus: 'requested',
    })
    expect(await ReturnRequest.countDocuments({ orderId: order._id, productId: product._id })).toBe(1)
    expect(await AuditLog.exists({
      entityType: 'return_request',
      entityId: response.body.data.returnRequest._id,
      action: 'return_request.created',
    })).toBeTruthy()
  })

  it('requires authentication and prevents customers from changing return status', async () => {
    const unauthenticated = await request(app).get('/api/returns')
    expect(unauthenticated.status).toBe(401)

    const product = await createProduct()
    const order = await createOrder(customer, product)
    const created = await requestReturn(order, product)
    const forbiddenUpdate = await request(app)
      .patch(`/api/returns/${created.body.data.returnRequest._id}/status`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ returnStatus: 'approved' })

    expect(forbiddenUpdate.status).toBe(403)
  })

  it('rejects orders owned by another customer, undelivered orders and products outside the order', async () => {
    const product = await createProduct()
    const anotherCustomerOrder = await createOrder(otherCustomer, product)
    const wrongOwner = await requestReturn(anotherCustomerOrder, product)
    expect(wrongOwner.status).toBe(404)

    const pendingOrder = await createOrder(customer, product, { orderStatus: 'pending' })
    const undelivered = await requestReturn(pendingOrder, product)
    expect(undelivered.status).toBe(404)

    const anotherProduct = await createProduct()
    const deliveredOrder = await createOrder(customer, product)
    const productNotInOrder = await requestReturn(deliveredOrder, anotherProduct)
    expect(productNotInOrder.status).toBe(400)
  })

  it('validates request reason and rejects duplicate active requests', async () => {
    const product = await createProduct()
    const order = await createOrder(customer, product)
    const invalidReason = await requestReturn(order, product, customerToken, { reason: 'not_a_reason' })
    expect(invalidReason.status).toBe(400)

    const first = await requestReturn(order, product)
    const duplicate = await requestReturn(order, product)
    expect(first.status).toBe(201)
    expect(duplicate.status).toBe(409)
  })

  it('rejects a request outside the configured return window', async () => {
    const product = await createProduct()
    const oldDate = new Date(Date.now() - 40 * 24 * 60 * 60 * 1000)
    const order = await createOrder(customer, product, {
      purchaseDate: oldDate,
      deliveryDate: oldDate,
    })
    const response = await requestReturn(order, product)

    expect(response.status).toBe(400)
    expect(response.body.error.message).toMatch(/window.*expired/i)
  })

  it('limits seller listings and status changes to returns for the seller products', async () => {
    const product = await createProduct()
    const order = await createOrder(customer, product)
    const created = await requestReturn(order, product)
    const returnId = created.body.data.returnRequest._id

    const ownList = await request(app)
      .get('/api/returns')
      .set('Authorization', `Bearer ${sellerToken}`)
    const unrelatedList = await request(app)
      .get('/api/returns')
      .set('Authorization', `Bearer ${otherSellerToken}`)
    const unrelatedDetail = await request(app)
      .get(`/api/returns/${returnId}`)
      .set('Authorization', `Bearer ${otherSellerToken}`)

    expect(ownList.status).toBe(200)
    expect(ownList.body.data.returnRequests.some(item => item._id === returnId)).toBe(true)
    expect(unrelatedList.body.data.returnRequests).toEqual([])
    expect(unrelatedDetail.status).toBe(404)

    const unrelatedUpdate = await request(app)
      .patch(`/api/returns/${returnId}/status`)
      .set('Authorization', `Bearer ${otherSellerToken}`)
      .send({ returnStatus: 'approved' })
    expect(unrelatedUpdate.status).toBe(404)

    const review = await request(app)
      .patch(`/api/returns/${returnId}/status`)
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({ returnStatus: 'under_review' })
    expect(review.status).toBe(200)
    expect(review.body.data.returnRequest.returnStatus).toBe('under_review')

    const approve = await request(app)
      .patch(`/api/returns/${returnId}/status`)
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({ returnStatus: 'approved' })
    expect(approve.status).toBe(200)
    expect(approve.body.data.returnRequest.returnStatus).toBe('approved')
    expect(await AuditLog.countDocuments({
      entityId: returnId,
      action: 'return_request.status_updated',
    })).toBe(2)
  })

  it('returns only the authenticated customer history', async () => {
    const product = await createProduct()
    const order = await createOrder(customer, product)
    await requestReturn(order, product)

    const history = await request(app)
      .get('/api/returns')
      .set('Authorization', `Bearer ${customerToken}`)
    expect(history.status).toBe(200)
    expect(history.body.data.returnRequests.length).toBeGreaterThan(0)
    expect(history.body.data.returnRequests.every(item => item.customerId._id === String(customer._id))).toBe(true)
  })

  it('preserves read-only return visibility for inspectors and administrators', async () => {
    const product = await createProduct()
    const order = await createOrder(customer, product)
    const created = await requestReturn(order, product)
    const returnId = created.body.data.returnRequest._id

    for (const token of [inspectorToken, adminToken]) {
      const listing = await request(app)
        .get('/api/returns')
        .set('Authorization', `Bearer ${token}`)
      const detail = await request(app)
        .get(`/api/returns/${returnId}`)
        .set('Authorization', `Bearer ${token}`)
      const statusChange = await request(app)
        .patch(`/api/returns/${returnId}/status`)
        .set('Authorization', `Bearer ${token}`)
        .send({ returnStatus: 'approved' })

      expect(listing.status).toBe(200)
      expect(detail.status).toBe(200)
      expect(statusChange.status).toBe(403)
    }
  })
})
