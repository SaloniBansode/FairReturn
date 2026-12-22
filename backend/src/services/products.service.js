import { Product, User } from '../models/index.js'
import { ApiError } from '../utils/ApiError.js'

function isDuplicateSku(error) {
  return error.code === 11000 && (error.keyPattern?.SKU || error.keyValue?.SKU)
}

function productFilterForUser(user) {
  if (user.role === 'admin') return {}
  if (user.role === 'seller') return { sellerId: user.id }
  return { status: 'active', stock: { $gt: 0 } }
}

async function findAccessibleProduct(id, user) {
  const product = await Product.findOne({ _id: id, ...productFilterForUser(user) })
    .populate('sellerId', 'name')
  if (!product) throw new ApiError(404, 'Product not found')
  return product
}

export async function listProducts(user) {
  return Product.find(productFilterForUser(user))
    .populate('sellerId', 'name')
    .sort({ createdAt: -1 })
    .limit(200)
}

export async function getProduct(id, user) {
  return findAccessibleProduct(id, user)
}

export async function createProduct(input, user) {
  let sellerId = user.id

  if (user.role === 'seller' && input.sellerId) {
    throw new ApiError(400, 'Sellers can only create products under their own account')
  }

  if (user.role === 'admin' && input.sellerId) {
    const seller = await User.findOne({ _id: input.sellerId, role: 'seller', isActive: true }).select('_id')
    if (!seller) throw new ApiError(400, 'The selected seller account is unavailable')
    sellerId = seller.id
  }

  const productData = { ...input }
  delete productData.sellerId
  try {
    return await Product.create({ ...productData, sellerId })
  } catch (error) {
    if (isDuplicateSku(error)) throw new ApiError(409, 'A product with that SKU already exists')
    throw error
  }
}

export async function updateProduct(id, changes, user) {
  const filter = { _id: id, ...productFilterForUser(user) }
  try {
    const product = await Product.findOneAndUpdate(
      filter,
      { $set: changes },
      { returnDocument: 'after', runValidators: true },
    ).populate('sellerId', 'name')
    if (!product) throw new ApiError(404, 'Product not found')
    return product
  } catch (error) {
    if (isDuplicateSku(error)) throw new ApiError(409, 'A product with that SKU already exists')
    throw error
  }
}

export async function deleteProduct(id, user) {
  const filter = { _id: id, ...productFilterForUser(user) }
  const product = await Product.findOneAndUpdate(
    filter,
    { $set: { status: 'archived' } },
    { returnDocument: 'after', runValidators: true },
  ).populate('sellerId', 'name')

  if (!product) throw new ApiError(404, 'Product not found')
  return product
}

export async function listProductIdsForSeller(sellerId) {
  const products = await Product.find({ sellerId }).select('_id').lean()
  return products.map(product => product._id)
}
