import { AuditLog, Order, Product, ReturnPolicy, ReturnRequest } from '../models/index.js'
import { ApiError } from '../utils/ApiError.js'

const sellerTransitions = {
  requested: ['under_review', 'approved', 'rejected'],
  under_review: ['approved', 'rejected'],
}

async function userProductIds(sellerId) {
  const products = await Product.find({ sellerId }).select('_id').lean()
  return products.map(product => product._id)
}

async function populateReturnRequests(query) {
  return ReturnRequest.find(query)
    .populate('orderId', 'orderNumber orderStatus purchaseDate deliveryDate')
    .populate('customerId', 'name')
    .populate('productId', 'name SKU category sellerId')
    .sort({ submittedAt: -1 })
    .limit(200)
}

async function findReturnForUser(id, user) {
  const query = { _id: id }
  if (user.role === 'customer') query.customerId = user.id
  else if (user.role === 'seller') query.productId = { $in: await userProductIds(user.id) }

  const returnRequest = await ReturnRequest.findOne(query)
    .populate('orderId', 'orderNumber orderStatus purchaseDate deliveryDate')
    .populate('customerId', 'name')
    .populate('productId', 'name SKU category sellerId')

  if (!returnRequest) throw new ApiError(404, 'Return request not found')
  return returnRequest
}

async function findEligiblePolicy(product) {
  const sellerPolicy = await ReturnPolicy.findOne({
    sellerId: product.sellerId,
    category: product.category,
    policyStatus: 'active',
  })
  if (sellerPolicy) return sellerPolicy

  return ReturnPolicy.findOne({
    sellerId: { $exists: false },
    category: product.category,
    policyStatus: 'active',
  })
}

function assertWithinReturnWindow(order, policy) {
  const eligibilityDate = order.deliveryDate || order.purchaseDate
  const expiresAt = new Date(eligibilityDate)
  expiresAt.setDate(expiresAt.getDate() + policy.returnWindowDays)
  if (Date.now() > expiresAt.getTime()) {
    throw new ApiError(400, 'The return window for this product has expired')
  }
}

export async function createReturnRequest(customer, input) {
  const order = await Order.findOne({
    _id: input.orderId,
    customerId: customer.id,
    orderStatus: 'delivered',
  })
  if (!order) throw new ApiError(404, 'Eligible delivered order not found')

  const orderItem = order.products.find(item => (
    String(item.productId).toLowerCase() === input.productId.toLowerCase()
  ))
  if (!orderItem) throw new ApiError(400, 'The selected product is not part of this order')

  const product = await Product.findById(input.productId)
  if (!product) throw new ApiError(404, 'Product not found')

  const policy = await findEligiblePolicy(product)
  if (!policy) throw new ApiError(400, 'No active return policy applies to this product')
  assertWithinReturnWindow(order, policy)

  try {
    const returnRequest = await ReturnRequest.create({
      orderId: order._id,
      customerId: customer.id,
      productId: product._id,
      reason: input.reason,
      description: input.description,
    })
    await AuditLog.create({
      userId: customer.id,
      action: 'return_request.created',
      entityType: 'return_request',
      entityId: returnRequest.id,
      details: { orderId: order.id, productId: product.id, returnStatus: returnRequest.returnStatus },
    })
    return returnRequest
  } catch (error) {
    if (error.code === 11000) {
      throw new ApiError(409, 'An active return request already exists for this order item')
    }
    throw error
  }
}

export async function listReturnRequests(user) {
  const query = user.role === 'customer'
    ? { customerId: user.id }
    : user.role === 'seller'
      ? { productId: { $in: await userProductIds(user.id) } }
      : {}
  return populateReturnRequests(query)
}

export async function getReturnRequest(id, user) {
  return findReturnForUser(id, user)
}

export async function updateReturnRequestStatus(id, seller, requestedStatus) {
  const returnRequest = await findReturnForUser(id, seller)
  const allowedStatuses = sellerTransitions[returnRequest.returnStatus] || []
  if (!allowedStatuses.includes(requestedStatus)) {
    throw new ApiError(409, `Return request cannot transition from ${returnRequest.returnStatus} to ${requestedStatus}`)
  }

  const updated = await ReturnRequest.findOneAndUpdate(
    { _id: id, returnStatus: returnRequest.returnStatus },
    { $set: { returnStatus: requestedStatus } },
    { returnDocument: 'after', runValidators: true },
  )
    .populate('orderId', 'orderNumber orderStatus purchaseDate deliveryDate')
    .populate('customerId', 'name')
    .populate('productId', 'name SKU category sellerId')

  if (!updated) throw new ApiError(409, 'Return request changed; reload and try again')
    await AuditLog.create({
      userId: seller.id,
      action: 'return_request.status_updated',
      entityType: 'return_request',
      entityId: updated.id,
      details: { from: returnRequest.returnStatus, to: requestedStatus },
    })
  return updated
}
