import mongoose from 'mongoose'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { connectDatabase, disconnectDatabase } from '../src/config/database.js'
import { env } from '../src/config/env.js'
import {
  Appeal,
  AuditLog,
  Inspection,
  Notification,
  Order,
  Product,
  ProductConditionRecord,
  ReturnPolicy,
  ReturnRequest,
  User,
  VerificationReport,
} from '../src/models/index.js'

const modelList = [
  User,
  Product,
  Order,
  ReturnRequest,
  ProductConditionRecord,
  VerificationReport,
  Inspection,
  Appeal,
  ReturnPolicy,
  Notification,
  AuditLog,
]
const testDbName = `fairreturn_test_${process.pid}_${Date.now()}`
let databaseConnected = false

function localTestUri() {
  const uri = process.env.MONGODB_TEST_URI || env.MONGODB_URI
  if (!uri) throw new Error('Set MONGODB_TEST_URI or MONGODB_URI to a local test MongoDB')

  const hostname = new URL(uri).hostname.replace(/^\[|\]$/g, '')
  if (!['localhost', '127.0.0.1', '::1'].includes(hostname)) {
    throw new Error('Model integration tests only run against a local MongoDB host')
  }

  return uri
}

async function getValidationError(document) {
  try {
    await document.validate()
    return undefined
  } catch (error) {
    return error
  }
}

beforeAll(async () => {
  await connectDatabase({
    uri: localTestUri(),
    dbName: testDbName,
    serverSelectionTimeoutMS: 3000,
  })
  databaseConnected = true
  await Promise.all(modelList.map(model => model.init()))
}, 15000)

afterAll(async () => {
  if (databaseConnected && mongoose.connection.name === testDbName) {
    await mongoose.connection.dropDatabase()
  }
  await disconnectDatabase()
})

describe('Mongoose database integration', () => {
  it('connects to the isolated local test database', () => {
    expect(mongoose.connection.readyState).toBe(1)
    expect(mongoose.connection.name).toBe(testDbName)
  })

  it('creates all models with references and timestamps', async () => {
    const seller = await User.create({
      name: 'Sample Seller',
      email: `seller-${Date.now()}@example.test`,
      passwordHash: 'a'.repeat(60),
      role: 'seller',
    })
    const customer = await User.create({
      name: 'Sample Customer',
      email: `customer-${Date.now()}@example.test`,
      passwordHash: 'b'.repeat(60),
      role: 'customer',
    })
    const inspector = await User.create({
      name: 'Sample Inspector',
      email: `inspector-${Date.now()}@example.test`,
      passwordHash: 'c'.repeat(60),
      role: 'inspector',
    })
    const product = await Product.create({
      name: 'Sample Trainers',
      category: 'Fashion',
      SKU: `TEST-${Date.now()}`,
      price: 89.5,
      sellerId: seller._id,
      stock: 5,
    })
    const order = await Order.create({
      orderNumber: `TEST-ORDER-${Date.now()}`,
      customerId: customer._id,
      products: [{ productId: product._id, quantity: 1, unitPrice: 89.5 }],
      totalAmount: 89.5,
    })
    const returnRequest = await ReturnRequest.create({
      orderId: order._id,
      customerId: customer._id,
      productId: product._id,
      reason: 'wrong_size',
    })
    const conditionRecord = await ProductConditionRecord.create({
      productId: product._id,
      orderId: order._id,
      recordedBy: seller._id,
      condition: 'new',
    })
    const verificationReport = await VerificationReport.create({
      returnRequestId: returnRequest._id,
      verificationType: 'manual',
      recommendation: 'manual_review',
      confidence: 0.5,
      reviewedBy: inspector._id,
    })
    const inspection = await Inspection.create({
      returnRequestId: returnRequest._id,
      inspectorId: inspector._id,
      physicalCondition: 'unknown',
    })
    const appeal = await Appeal.create({
      returnRequestId: returnRequest._id,
      customerId: customer._id,
      appealReason: 'Please review the additional evidence.',
      reviewedBy: inspector._id,
    })
    const policy = await ReturnPolicy.create({
      sellerId: seller._id,
      category: 'Fashion',
      returnWindowDays: 30,
    })
    const notification = await Notification.create({
      userId: customer._id,
      title: 'Return received',
      message: 'Your return request was received.',
      notificationType: 'return_update',
    })
    const auditLog = await AuditLog.create({
      userId: inspector._id,
      action: 'inspection.created',
      entityType: 'inspection',
      entityId: inspection.id,
    })

    await Promise.all([
      product.populate('sellerId'),
      order.populate(['customerId', 'products.productId']),
      returnRequest.populate(['orderId', 'customerId', 'productId']),
      conditionRecord.populate(['productId', 'orderId', 'recordedBy']),
      verificationReport.populate(['returnRequestId', 'reviewedBy']),
      inspection.populate(['returnRequestId', 'inspectorId']),
      appeal.populate(['returnRequestId', 'customerId', 'reviewedBy']),
      policy.populate('sellerId'),
      notification.populate('userId'),
      auditLog.populate('userId'),
    ])
    expect(product.sellerId.email).toContain('@example.test')
    expect(order.customerId.email).toContain('@example.test')
    expect(order.products[0].productId.SKU).toMatch(/^TEST-/)
    expect(order.purchaseDate).toBeInstanceOf(Date)
    expect(returnRequest.orderId.orderNumber).toMatch(/^TEST-ORDER-/)
    expect(returnRequest.customerId.name).toBe('Sample Customer')
    expect(conditionRecord.recordedBy.name).toBe('Sample Seller')
    expect(verificationReport.returnRequestId._id).toEqual(returnRequest._id)
    expect(verificationReport.reviewedBy.name).toBe('Sample Inspector')
    expect(inspection.returnRequestId._id).toEqual(returnRequest._id)
    expect(inspection.inspectorId.name).toBe('Sample Inspector')
    expect(appeal.customerId.name).toBe('Sample Customer')
    expect(appeal.reviewedBy.name).toBe('Sample Inspector')
    expect(policy.sellerId.name).toBe('Sample Seller')
    expect(notification.userId.name).toBe('Sample Customer')
    expect(auditLog.userId.name).toBe('Sample Inspector')
    expect(conditionRecord.recordedAt).toBeInstanceOf(Date)
    expect(returnRequest.submittedAt).toBeInstanceOf(Date)
    expect(verificationReport.createdAt).toBeInstanceOf(Date)
    expect(notification.createdAt).toBeInstanceOf(Date)
    expect(inspection.inspectionStatus).toBe('assigned')
    expect(appeal.appealStatus).toBe('submitted')
    expect(policy.policyStatus).toBe('draft')
    expect(notification.isRead).toBe(false)
    expect(auditLog.timestamp).toBeInstanceOf(Date)
    for (const document of [seller, customer, product, order, returnRequest, conditionRecord, inspection, appeal, policy]) {
      expect(document.createdAt).toBeInstanceOf(Date)
      expect(document.updatedAt).toBeInstanceOf(Date)
    }
    expect(JSON.parse(JSON.stringify(customer))).not.toHaveProperty('passwordHash')
  })

  it('validates required fields for all 11 models', async () => {
    const requiredFieldsByModel = new Map([
      [User, ['name', 'email', 'passwordHash']],
      [Product, ['name', 'category', 'SKU', 'price', 'sellerId']],
      [Order, ['orderNumber', 'customerId', 'products', 'totalAmount']],
      [ReturnRequest, ['orderId', 'customerId', 'productId', 'reason']],
      [ProductConditionRecord, ['productId', 'orderId', 'recordedBy', 'condition']],
      [VerificationReport, ['returnRequestId', 'verificationType', 'recommendation']],
      [Inspection, ['returnRequestId', 'inspectorId']],
      [Appeal, ['returnRequestId', 'customerId', 'appealReason']],
      [ReturnPolicy, ['category', 'returnWindowDays']],
      [Notification, ['userId', 'title', 'message', 'notificationType']],
      [AuditLog, ['action', 'entityType', 'entityId']],
    ])

    for (const [Model, fields] of requiredFieldsByModel) {
      const validationError = await getValidationError(new Model({}))
      expect(validationError, Model.modelName).toBeInstanceOf(mongoose.Error.ValidationError)
      for (const field of fields) {
        expect(validationError.errors[field], `${Model.modelName}.${field}`).toBeDefined()
      }
    }
  })

  it('rejects invalid enums, ranges, formats, and types', async () => {
    await expect(new User({
      name: 'Invalid User',
      email: 'not-an-email',
      passwordHash: 'short',
      role: 'unknown',
    }).validate()).rejects.toMatchObject({ name: 'ValidationError' })

    await expect(new Product({
      name: 'Invalid Product',
      category: 'Fashion',
      SKU: `BAD-${Date.now()}`,
      price: -1,
      sellerId: new mongoose.Types.ObjectId(),
      stock: 1.5,
      status: 'unknown',
    }).validate()).rejects.toMatchObject({ name: 'ValidationError' })

    await expect(new Order({
      orderNumber: 'INVALID',
      customerId: new mongoose.Types.ObjectId(),
      products: [],
      totalAmount: 1,
      orderStatus: 'not-a-status',
    }).validate()).rejects.toMatchObject({ name: 'ValidationError' })

    const enumFields = [
      [User, 'role'],
      [Product, 'status'],
      [Order, 'orderStatus'],
      [ReturnRequest, 'reason'],
      [ReturnRequest, 'returnStatus'],
      [ProductConditionRecord, 'condition'],
      [VerificationReport, 'verificationType'],
      [VerificationReport, 'recommendation'],
      [Inspection, 'inspectionStatus'],
      [Inspection, 'physicalCondition'],
      [Appeal, 'appealStatus'],
      [ReturnPolicy, 'policyStatus'],
      [Notification, 'notificationType'],
      [AuditLog, 'entityType'],
    ]

    for (const [Model, field] of enumFields) {
      const document = new Model({})
      document.set(field, 'invalid-enum-value')
      const validationError = await getValidationError(document)
      expect(validationError.errors[field], `${Model.modelName}.${field}`).toBeDefined()
    }
  })

  it('creates expected indexes and enforces unique identity indexes', async () => {
    for (const Model of modelList) {
      const indexes = await Model.listIndexes()
      expect(indexes.length, Model.modelName).toBeGreaterThan(1)
    }

    const uniqueIndexes = [
      [User, 'email'],
      [Product, 'SKU'],
      [Order, 'orderNumber'],
    ]

    for (const [Model, field] of uniqueIndexes) {
      const indexes = await Model.listIndexes()
      expect(indexes.some(index => index.unique && index.key[field] === 1), `${Model.modelName}.${field}`)
        .toBe(true)
    }

    const returnPolicyIndexes = await ReturnPolicy.listIndexes()
    expect(returnPolicyIndexes.some(index => index.unique && index.key.sellerId === 1 && index.key.category === 1))
      .toBe(true)
    expect(ReturnRequest.schema.indexes().length).toBeGreaterThan(0)
  })

  it('enforces unique email and SKU indexes in MongoDB', async () => {
    const email = `duplicate-${Date.now()}@example.test`
    await User.create({ name: 'Unique User', email, passwordHash: 'd'.repeat(60) })
    await expect(User.create({ name: 'Duplicate User', email, passwordHash: 'e'.repeat(60) }))
      .rejects.toMatchObject({ code: 11000 })

    const seller = await User.create({
      name: 'SKU Seller',
      email: `sku-seller-${Date.now()}@example.test`,
      passwordHash: 'f'.repeat(60),
      role: 'seller',
    })
    const SKU = `DUP-${Date.now()}`
    await Product.create({ name: 'First Product', category: 'Other', SKU, price: 10, sellerId: seller._id })
    await expect(Product.create({
      name: 'Duplicate Product',
      category: 'Other',
      SKU,
      price: 15,
      sellerId: seller._id,
    })).rejects.toMatchObject({ code: 11000 })
  })
})
