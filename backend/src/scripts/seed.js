import { randomBytes } from 'node:crypto'
import bcrypt from 'bcryptjs'
import { connectDatabase, disconnectDatabase } from '../config/database.js'
import { env } from '../config/env.js'
import { Order, Product, User } from '../models/index.js'

async function seedSampleData() {
  if (env.NODE_ENV === 'production' || process.env.ALLOW_SAMPLE_SEED !== 'true') {
    throw new Error('Sample seeding is disabled. Set ALLOW_SAMPLE_SEED=true in a non-production environment to continue.')
  }

  await connectDatabase()
  const generatedPasswordHash = await bcrypt.hash(randomBytes(32).toString('hex'), 12)

  const seller = await User.findOneAndUpdate(
    { email: 'sample-seller@example.test' },
    { $setOnInsert: { name: 'Sample Seller', email: 'sample-seller@example.test', passwordHash: generatedPasswordHash, role: 'seller' } },
    { upsert: true, returnDocument: 'after', runValidators: true },
  )
  const customer = await User.findOneAndUpdate(
    { email: 'sample-customer@example.test' },
    { $setOnInsert: { name: 'Sample Customer', email: 'sample-customer@example.test', passwordHash: generatedPasswordHash, role: 'customer' } },
    { upsert: true, returnDocument: 'after', runValidators: true },
  )

  const product = await Product.findOneAndUpdate(
    { SKU: 'SAMPLE-TRAINER-001' },
    {
      $setOnInsert: {
        name: 'Sample canvas trainers',
        description: 'Development seed item; fictional product record.',
        category: 'Fashion',
        SKU: 'SAMPLE-TRAINER-001',
        price: 89,
        sellerId: seller._id,
        stock: 12,
        status: 'active',
      },
    },
    { upsert: true, returnDocument: 'after', runValidators: true },
  )

  await Order.findOneAndUpdate(
    { orderNumber: 'SAMPLE-ORDER-001' },
    {
      $setOnInsert: {
        orderNumber: 'SAMPLE-ORDER-001',
        customerId: customer._id,
        products: [{ productId: product._id, quantity: 1, unitPrice: product.price }],
        totalAmount: product.price,
        orderStatus: 'delivered',
      },
    },
    { upsert: true, returnDocument: 'after', runValidators: true },
  )

  console.log('Sample users, product, and order are ready.')
}

seedSampleData()
  .catch(error => {
    console.error(error.message)
    process.exitCode = 1
  })
  .finally(disconnectDatabase)
