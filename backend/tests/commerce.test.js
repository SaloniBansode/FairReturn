import mongoose from 'mongoose'
import jwt from 'jsonwebtoken'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import request from 'supertest'
import { connectDatabase, disconnectDatabase } from '../src/config/database.js'
import { env } from '../src/config/env.js'
import { createApp } from '../src/app.js'
import { Order, Product, User } from '../src/models/index.js'

const app = createApp()
const testDbName = `fairreturn_commerce_test_${process.pid}_${Date.now()}`
let databaseConnected = false
let seller
let otherSeller
let customer
let otherCustomer
let admin
let sellerToken
let otherSellerToken
let customerToken
let otherCustomerToken
let adminToken

function localTestUri() {
  const uri = process.env.MONGODB_TEST_URI || env.MONGODB_URI
  if (!uri) throw new Error('Set MONGODB_TEST_URI or MONGODB_URI to a local test MongoDB')

  const hostname = new URL(uri).hostname.replace(/^\[|\]$/g, '')
  if (!['localhost', '127.0.0.1', '::1'].includes(hostname)) {
    throw new Error('Commerce tests only run against a local MongoDB host')
  }

  return uri
}

async function createUser(role) {
  const user = await User.create({
    name: `Test ${role}`,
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

async function createProduct(overrides = {}) {
  return Product.create({
    name: 'Test Product',
    description: 'Commerce test item',
    category: 'Test',
    SKU: `TEST-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
    price: 19.99,
    sellerId: seller._id,
    stock: 5,
    status: 'active',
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
  await Promise.all([User.init(), Product.init(), Order.init()])

  ;({ user: seller, token: sellerToken } = await createUser('seller'))
  ;({ user: otherSeller, token: otherSellerToken } = await createUser('seller'))
  ;({ user: customer, token: customerToken } = await createUser('customer'))
  ;({ user: otherCustomer, token: otherCustomerToken } = await createUser('customer'))
  ;({ user: admin, token: adminToken } = await createUser('admin'))
}, 15000)

afterAll(async () => {
  if (databaseConnected && mongoose.connection.name === testDbName) {
    await mongoose.connection.dropDatabase()
  }
  await disconnectDatabase()
})

describe('Product and order management', () => {
  it('creates, lists, reads, updates, and archives products with ownership checks', async () => {
    const customerCreate = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ name: 'Customer item', SKU: `CUSTOMER-${Date.now()}`, category: 'Test', price: 1, stock: 1 })
    expect(customerCreate.status).toBe(403)

    const created = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({
        name: 'Seller-owned item',
        SKU: `OWN-${Date.now()}`,
        category: 'Home',
        price: 12.5,
        stock: 7,
      })

    expect(created.status).toBe(201)
    expect(created.body.data.product.sellerId).toBe(seller.id)
    const productId = created.body.data.product._id

    const customerList = await request(app)
      .get('/api/products')
      .set('Authorization', `Bearer ${customerToken}`)
    expect(customerList.status).toBe(200)
    expect(customerList.body.data.products.some(product => product._id === productId)).toBe(true)

    const detail = await request(app)
      .get(`/api/products/${productId}`)
      .set('Authorization', `Bearer ${customerToken}`)
    expect(detail.status).toBe(200)
    expect(detail.body.data.product.name).toBe('Seller-owned item')

    const adminList = await request(app)
      .get('/api/products')
      .set('Authorization', `Bearer ${adminToken}`)
    expect(adminList.body.data.products.some(product => product._id === productId)).toBe(true)
    const adminUpdate = await request(app)
      .patch(`/api/products/${productId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ description: 'Updated by an administrator' })
    expect(adminUpdate.status).toBe(200)
    expect(adminUpdate.body.data.product.description).toBe('Updated by an administrator')

    const forbiddenUpdate = await request(app)
      .patch(`/api/products/${productId}`)
      .set('Authorization', `Bearer ${otherSellerToken}`)
      .send({ price: 1 })
    expect(forbiddenUpdate.status).toBe(404)

    const updated = await request(app)
      .patch(`/api/products/${productId}`)
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({ price: 14.25, stock: 8 })
    expect(updated.status).toBe(200)
    expect(updated.body.data.product.price).toBe(14.25)
    expect(updated.body.data.product.stock).toBe(8)

    const archived = await request(app)
      .delete(`/api/products/${productId}`)
      .set('Authorization', `Bearer ${sellerToken}`)
    expect(archived.status).toBe(200)
    expect(archived.body.data.product.status).toBe('archived')
    expect((await Product.findById(productId)).status).toBe('archived')
  })

  it('validates product input and rejects duplicate SKUs', async () => {
    const invalid = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({ name: 'Invalid', SKU: 'bad', category: 'Test', price: -1, stock: 1 })
    expect(invalid.status).toBe(400)

    const SKU = `UNIQUE-${Date.now()}`
    const first = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({ name: 'First', SKU, category: 'Test', price: 1, stock: 1 })
    const duplicate = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({ name: 'Second', SKU, category: 'Test', price: 1, stock: 1 })
    expect(first.status).toBe(201)
    expect(duplicate.status).toBe(409)
  })

  it('atomically rejects overselling and preserves the price snapshot', async () => {
    const product = await createProduct({ stock: 3, price: 19.99 })
    const requests = [1, 2].map(() => request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ products: [{ productId: product.id, quantity: 2 }] }))
    const responses = await Promise.all(requests)

    expect(responses.map(response => response.status).sort()).toEqual([201, 409])
    const orderResponse = responses.find(response => response.status === 201)
    expect(orderResponse.body.data.order).toMatchObject({
      customerId: customer.id,
      totalAmount: 39.98,
      orderStatus: 'pending',
    })
    expect(orderResponse.body.data.order.orderNumber).toMatch(/^ORD-[A-F0-9]{20}$/)
    expect(orderResponse.body.data.order.products[0]).toMatchObject({
      quantity: 2,
      unitPrice: 19.99,
    })
    expect((await Product.findById(product.id)).stock).toBe(1)
  })

  it('limits order history and detail access to the customer and related seller', async () => {
    const product = await createProduct({ stock: 4 })
    const placed = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ products: [{ productId: product.id, quantity: 1 }] })
    const orderId = placed.body.data.order._id

    const customerHistory = await request(app)
      .get('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
    const otherHistory = await request(app)
      .get(`/api/orders/${orderId}`)
      .set('Authorization', `Bearer ${otherCustomerToken}`)
    const sellerOrder = await request(app)
      .get(`/api/orders/${orderId}`)
      .set('Authorization', `Bearer ${sellerToken}`)
    const unrelatedSellerOrder = await request(app)
      .get(`/api/orders/${orderId}`)
      .set('Authorization', `Bearer ${otherSellerToken}`)
    const adminHistory = await request(app)
      .get('/api/orders')
      .set('Authorization', `Bearer ${adminToken}`)

    expect(customerHistory.body.data.orders.some(order => order._id === orderId)).toBe(true)
    expect(otherHistory.status).toBe(404)
    expect(sellerOrder.status).toBe(200)
    expect(sellerOrder.body.data.order.products).toHaveLength(1)
    expect(unrelatedSellerOrder.status).toBe(404)
    expect(adminHistory.body.data.orders.some(order => order._id === orderId)).toBe(true)
  })

  it('allows customer cancellation once and restores stock exactly once', async () => {
    const product = await createProduct({ stock: 6 })
    const placed = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ products: [{ productId: product.id, quantity: 2 }] })
    const orderId = placed.body.data.order._id
    expect((await Product.findById(product.id)).stock).toBe(4)

    const cancelled = await request(app)
      .patch(`/api/orders/${orderId}/status`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ orderStatus: 'cancelled' })
    expect(cancelled.status).toBe(200)
    expect(cancelled.body.data.order.orderStatus).toBe('cancelled')
    expect((await Product.findById(product.id)).stock).toBe(6)

    const repeated = await request(app)
      .patch(`/api/orders/${orderId}/status`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ orderStatus: 'cancelled' })
    expect(repeated.status).toBe(403)
    expect((await Product.findById(product.id)).stock).toBe(6)
  })

  it('enforces seller status transitions and forbids mixed-seller orders', async () => {
    const sellerProduct = await createProduct({ stock: 4 })
    const otherProduct = await createProduct({ sellerId: otherSeller._id, stock: 4 })
    const mixed = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ products: [
        { productId: sellerProduct.id, quantity: 1 },
        { productId: otherProduct.id, quantity: 1 },
      ] })
    expect(mixed.status).toBe(400)
    expect((await Product.findById(sellerProduct.id)).stock).toBe(4)
    expect((await Product.findById(otherProduct.id)).stock).toBe(4)

    const placed = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ products: [{ productId: sellerProduct.id, quantity: 1 }] })
    const orderId = placed.body.data.order._id
    const forbiddenCustomerTransition = await request(app)
      .patch(`/api/orders/${orderId}/status`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ orderStatus: 'confirmed' })
    expect(forbiddenCustomerTransition.status).toBe(403)

    for (const orderStatus of ['confirmed', 'shipped', 'delivered']) {
      const response = await request(app)
        .patch(`/api/orders/${orderId}/status`)
        .set('Authorization', `Bearer ${sellerToken}`)
        .send({ orderStatus })
      expect(response.status).toBe(200)
      expect(response.body.data.order.orderStatus).toBe(orderStatus)
    }

    const invalidTransition = await request(app)
      .patch(`/api/orders/${orderId}/status`)
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({ orderStatus: 'cancelled' })
    expect(invalidTransition.status).toBe(409)
  })
})
