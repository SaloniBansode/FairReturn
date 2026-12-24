import { Appeal, Order, Product, ReturnRequest, User } from '../models/index.js'

const activeReturnStatuses = ['requested', 'under_review', 'inspection', 'appealed']
const openAppealStatuses = ['submitted', 'in_review']
const trendMonths = 6

function getTrendStart(now) {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - trendMonths + 1, 1))
}

function formatReturnTrend(monthlyCounts, now) {
  const countsByMonth = new Map(monthlyCounts.map(({ _id, returns }) => [_id, returns]))

  return Array.from({ length: trendMonths }, (_, index) => {
    const month = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - trendMonths + 1 + index, 1))
    const key = month.toISOString().slice(0, 7)
    return {
      name: new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' }).format(month),
      returns: countsByMonth.get(key) || 0,
    }
  })
}

async function getReturnTrend(match, now) {
  const monthlyCounts = await ReturnRequest.aggregate([
    { $match: { ...match, submittedAt: { $gte: getTrendStart(now) } } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m', date: '$submittedAt', timezone: 'UTC' } },
        returns: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ])
  return formatReturnTrend(monthlyCounts, now)
}

async function getCustomerSummary(user, now) {
  const customerId = user.id
  const [activeOrders, completedOrders, openReturns, appeals, recentReturns] = await Promise.all([
    Order.countDocuments({ customerId, orderStatus: { $nin: ['delivered', 'cancelled'] } }),
    Order.countDocuments({ customerId, orderStatus: 'delivered' }),
    ReturnRequest.countDocuments({ customerId, returnStatus: { $in: activeReturnStatuses } }),
    Appeal.countDocuments({ customerId, appealStatus: { $in: openAppealStatuses } }),
    ReturnRequest.find({ customerId })
      .sort({ submittedAt: -1 })
      .limit(5)
      .select('orderId productId reason returnStatus submittedAt')
      .populate('orderId', 'orderNumber')
      .populate('productId', 'name')
      .lean(),
  ])

  return {
    role: 'customer',
    stats: { activeOrders, openReturns, completedOrders, appeals },
    recentReturns: recentReturns.map(returnRequest => ({
      id: String(returnRequest._id),
      orderNumber: returnRequest.orderId?.orderNumber || 'Order unavailable',
      productName: returnRequest.productId?.name || 'Product unavailable',
      reason: returnRequest.reason,
      status: returnRequest.returnStatus,
      submittedAt: returnRequest.submittedAt,
    })),
    returnTrend: await getReturnTrend({ customerId: user._id }, now),
  }
}

async function getSellerSummary(user, now) {
  const products = await Product.find({ sellerId: user.id }).select('_id').lean()
  const productIds = products.map(product => product._id)
  const returnQuery = { productId: { $in: productIds } }
  const [totalOrders, returnRequests, underReview, activeProducts, returnTrend] = await Promise.all([
    Order.countDocuments({ 'products.productId': { $in: productIds } }),
    ReturnRequest.countDocuments(returnQuery),
    ReturnRequest.countDocuments({
      ...returnQuery,
      returnStatus: { $in: ['under_review', 'inspection'] },
    }),
    Product.countDocuments({ sellerId: user.id, status: 'active' }),
    getReturnTrend(returnQuery, now),
  ])

  return {
    role: 'seller',
    stats: { totalOrders, returnRequests, underReview, activeProducts },
    returnTrend,
  }
}

async function getAdminSummary(now) {
  const [users, products, activeReturns, disputedDecisions, returnTrend] = await Promise.all([
    User.countDocuments(),
    Product.countDocuments({ status: { $ne: 'archived' } }),
    ReturnRequest.countDocuments({ returnStatus: { $in: activeReturnStatuses } }),
    Appeal.countDocuments({ appealStatus: { $in: openAppealStatuses } }),
    getReturnTrend({}, now),
  ])

  return {
    role: 'admin',
    stats: { users, products, activeReturns, disputedDecisions },
    returnTrend,
  }
}

export async function getDashboardSummary(user, now = new Date()) {
  if (user.role === 'customer') return getCustomerSummary(user, now)
  if (user.role === 'seller') return getSellerSummary(user, now)
  return getAdminSummary(now)
}
