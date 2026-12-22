import { randomUUID } from 'node:crypto'
import { Order, Product } from '../models/index.js'
import { ApiError } from '../utils/ApiError.js'
import { listProductIdsForSeller } from './products.service.js'

function orderQueryForUser(user, sellerProductIds) {
  if (user.role === 'admin') return {}
  if (user.role === 'customer') return { customerId: user.id }
  return { 'products.productId': { $in: sellerProductIds } }
}

async function populateOrders(query) {
  return Order.find(query)
    .populate('customerId', 'name')
    .populate('products.productId', 'name SKU sellerId images')
    .sort({ purchaseDate: -1 })
    .limit(200)
}

function filterSellerOrderItems(order, sellerId) {
  const result = order.toObject()
  result.products = result.products.filter(item => (
    item.productId && String(item.productId.sellerId) === String(sellerId)
  ))
  return result
}

async function ordersVisibleToUser(user) {
  const sellerProductIds = user.role === 'seller'
    ? await listProductIdsForSeller(user.id)
    : []
  const orders = await populateOrders(orderQueryForUser(user, sellerProductIds))
  return user.role === 'seller'
    ? orders.map(order => filterSellerOrderItems(order, user.id))
    : orders
}

export async function listOrders(user) {
  return ordersVisibleToUser(user)
}

async function findVisibleOrder(id, user) {
  const sellerProductIds = user.role === 'seller'
    ? await listProductIdsForSeller(user.id)
    : []
  const query = { _id: id, ...orderQueryForUser(user, sellerProductIds) }
  const order = await populateOrders(query).then(orders => orders[0])
  if (!order) throw new ApiError(404, 'Order not found')
  return order
}

export async function getOrder(id, user) {
  const order = await findVisibleOrder(id, user)
  return user.role === 'seller' ? filterSellerOrderItems(order, user.id) : order
}

function mergeRequestedProducts(requestedProducts) {
  const quantities = new Map()
  for (const item of requestedProducts) {
    const quantity = (quantities.get(item.productId) || 0) + item.quantity
    if (quantity > 1000) throw new ApiError(400, 'A product quantity cannot exceed 1000')
    quantities.set(item.productId, quantity)
  }
  return [...quantities].map(([productId, quantity]) => ({ productId, quantity }))
}

async function rollbackReservations(reservations, originalError) {
  const rollbackResults = await Promise.allSettled(reservations.map(({ productId, quantity }) => (
    Product.updateOne({ _id: productId }, { $inc: { stock: quantity } })
  )))
  const rollbackErrors = rollbackResults
    .filter(result => result.status === 'rejected')
    .map(result => result.reason)
  rollbackResults.forEach((result, index) => {
    if (result.status === 'fulfilled' && result.value.matchedCount !== 1) {
      rollbackErrors.push(new Error(`Unable to restore reserved product ${reservations[index].productId}`))
    }
  })
  if (rollbackErrors.length) {
    throw new AggregateError([originalError, ...rollbackErrors], 'Order creation failed and inventory rollback was incomplete')
  }
}

export async function createOrder(customerId, input) {
  const requestedProducts = mergeRequestedProducts(input.products)
  const productIds = requestedProducts.map(item => item.productId)
  const products = await Product.find({ _id: { $in: productIds }, status: 'active' })
  if (products.length !== productIds.length) {
    throw new ApiError(404, 'One or more products are unavailable')
  }

  if (new Set(products.map(product => String(product.sellerId))).size > 1) {
    throw new ApiError(400, 'Each order can contain products from only one seller')
  }

  const productById = new Map(products.map(product => [String(product.id), product]))
  const orderProducts = requestedProducts.map(({ productId, quantity }) => {
    const product = productById.get(productId)
    return {
      productId,
      quantity,
      unitPrice: Math.round(product.price * 100) / 100,
    }
  })
  const totalCents = orderProducts.reduce((total, item) => (
    total + Math.round(item.unitPrice * 100) * item.quantity
  ), 0)
  const reservations = []

  try {
    for (const item of orderProducts) {
      const reserved = await Product.findOneAndUpdate(
        { _id: item.productId, status: 'active', stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity } },
        { returnDocument: 'after' },
      ).select('_id')

      if (!reserved) throw new ApiError(409, 'Insufficient stock for one or more products')
      reservations.push(item)
    }

    return await Order.create({
      orderNumber: `ORD-${randomUUID().replace(/-/g, '').slice(0, 20).toUpperCase()}`,
      customerId,
      products: orderProducts,
      totalAmount: totalCents / 100,
      orderStatus: 'pending',
      purchaseDate: new Date(),
    })
  } catch (error) {
    if (reservations.length) await rollbackReservations(reservations, error)
    throw error
  }
}

const transitions = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
}

export async function updateOrderStatus(id, user, requestedStatus) {
  const order = await findVisibleOrder(id, user)

  if (user.role === 'customer') {
    if (requestedStatus !== 'cancelled' || order.orderStatus !== 'pending') {
      throw new ApiError(403, 'Customers may only cancel their own pending orders')
    }
  } else if (user.role === 'seller' && order.products.some(item => (
    !item.productId || String(item.productId.sellerId) !== String(user.id)
  ))) {
    throw new ApiError(403, 'Sellers may only update orders containing only their products')
  } else if (!(transitions[order.orderStatus] || []).includes(requestedStatus)) {
    throw new ApiError(409, `Order cannot transition from ${order.orderStatus} to ${requestedStatus}`)
  }

  const updatedOrder = await Order.findOneAndUpdate(
    { _id: order.id, orderStatus: order.orderStatus },
    { $set: { orderStatus: requestedStatus } },
    { returnDocument: 'after', runValidators: true },
  )
  if (!updatedOrder) throw new ApiError(409, 'Order status changed; reload and try again')

  if (requestedStatus === 'cancelled') {
    const stockResults = await Promise.all(updatedOrder.products.map(item => (
      Product.updateOne({ _id: item.productId }, { $inc: { stock: item.quantity } })
    )))
    if (stockResults.some(result => result.matchedCount !== 1)) {
      throw new Error('Order was cancelled but one or more inventory records could not be restored')
    }
  }

  return updatedOrder
}
