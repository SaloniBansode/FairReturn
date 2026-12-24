import mongoose from 'mongoose'
import jwt from 'jsonwebtoken'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import request from 'supertest'
import { connectDatabase, disconnectDatabase } from '../src/config/database.js'
import { env } from '../src/config/env.js'
import { createApp } from '../src/app.js'
import { Appeal, Order, Product, ReturnRequest, User } from '../src/models/index.js'

const app = createApp()
const testDbName = `fairreturn_dashboard_test_${process.pid}_${Date.now()}`
let databaseConnected = false
let customer
let customerToken
let sellerToken
let adminToken
let inspectorToken

function localTestUri() {
  const uri = process.env.MONGODB_TEST_URI || env.MONGODB_URI
  if (!uri) throw new Error('Set MONGODB_TEST_URI or MONGODB_URI to a local test MongoDB')

  const hostname = new URL(uri).hostname.replace(/^\[|\]$/g, '')
  if (!['localhost', '127.0.0.1', '::1'].includes(hostname)) {
    throw new Error('Dashboard tests only run against a local MongoDB host')
  }

  return uri
}

async function createUser(role) {
  const user = await User.create({
    name: `Dashboard ${role}`,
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
    Appeal.init(),
  ])

  const seller = await createUser('seller')
  const otherSeller = await createUser('seller')
  const customerAccount = await createUser('customer')
  const otherCustomer = await createUser('customer')
  const admin = await createUser('admin')
  const inspector = await createUser('inspector')
  customer = customerAccount.user
  customerToken = customerAccount.token
  sellerToken = seller.token
  adminToken = admin.token
  inspectorToken = inspector.token

  const ownProduct = await Product.create({
    name: 'Seller product',
    category: 'Test',
    SKU: `DASH-${Date.now()}-OWN`,
    price: 25,
    sellerId: seller.user.id,
    stock: 5,
    status: 'active',
  })
  const otherProduct = await Product.create({
    name: 'Other seller product',
    category: 'Test',
    SKU: `DASH-${Date.now()}-OTHER`,
    price: 30,
    sellerId: otherSeller.user.id,
    stock: 5,
    status: 'active',
  })
  const customerOrder = await Order.create({
    orderNumber: `DASH-${Date.now()}-CUSTOMER`,
    customerId: customer.id,
    products: [{ productId: ownProduct.id, quantity: 1, unitPrice: 25 }],
    totalAmount: 25,
    orderStatus: 'pending',
  })
  const otherOrder = await Order.create({
    orderNumber: `DASH-${Date.now()}-OTHER`,
    customerId: otherCustomer.user.id,
    products: [{ productId: otherProduct.id, quantity: 1, unitPrice: 30 }],
    totalAmount: 30,
    orderStatus: 'delivered',
  })
  const ownReturn = await ReturnRequest.create({
    orderId: customerOrder.id,
    customerId: customer.id,
    productId: ownProduct.id,
    reason: 'damaged',
    returnStatus: 'requested',
  })
  await ReturnRequest.create({
    orderId: otherOrder.id,
    customerId: otherCustomer.user.id,
    productId: otherProduct.id,
    reason: 'wrong_size',
    returnStatus: 'requested',
  })
  await Appeal.create({
    returnRequestId: ownReturn.id,
    customerId: customer.id,
    appealReason: 'Please review this return',
  })
}, 15000)

afterAll(async () => {
  if (databaseConnected && mongoose.connection.name === testDbName) {
    await mongoose.connection.dropDatabase()
  }
  await disconnectDatabase()
})

describe('Dashboard summaries', () => {
  it('requires authentication and limits summaries to supported roles', async () => {
    const anonymous = await request(app).get('/api/dashboard')
    expect(anonymous.status).toBe(401)

    const inspector = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${inspectorToken}`)
    expect(inspector.status).toBe(403)
  })

  it('returns only the authenticated customer’s own summary data', async () => {
    const response = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${customerToken}`)

    expect(response.status).toBe(200)
    expect(response.body.data.summary).toMatchObject({
      role: 'customer',
      stats: { activeOrders: 1, openReturns: 1, completedOrders: 0, appeals: 1 },
    })
    expect(response.body.data.summary.recentReturns).toHaveLength(1)
    expect(response.body.data.summary.returnTrend.reduce((total, month) => total + month.returns, 0)).toBe(1)
    expect(response.body.data.summary.recentReturns[0]).toMatchObject({
      orderNumber: expect.stringContaining('-CUSTOMER'),
      productName: 'Seller product',
      status: 'requested',
    })
  })

  it('limits seller data to seller-owned products and returns platform totals to admins', async () => {
    const sellerResponse = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${sellerToken}`)
    expect(sellerResponse.status).toBe(200)
    expect(sellerResponse.body.data.summary).toMatchObject({
      role: 'seller',
      stats: { totalOrders: 1, returnRequests: 1, underReview: 0, activeProducts: 1 },
    })
    expect(sellerResponse.body.data.summary.returnTrend.reduce((total, month) => total + month.returns, 0)).toBe(1)

    const adminResponse = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${adminToken}`)
    expect(adminResponse.status).toBe(200)
    expect(adminResponse.body.data.summary).toMatchObject({
      role: 'admin',
      stats: { users: 6, products: 2, activeReturns: 2, disputedDecisions: 1 },
    })
    expect(adminResponse.body.data.summary.returnTrend.reduce((total, month) => total + month.returns, 0)).toBe(2)
  })
})
