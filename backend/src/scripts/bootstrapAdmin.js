import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { connectDatabase, disconnectDatabase } from '../config/database.js'
import { env } from '../config/env.js'
import { User } from '../models/index.js'

const adminInputSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().toLowerCase().email().max(254),
  phone: z.string().trim().min(7).max(32),
  password: z.string().min(12).max(72)
    .refine(password => Buffer.byteLength(password, 'utf8') <= 72, 'Password is too long'),
})

async function bootstrapAdmin() {
  if (process.env.ALLOW_ADMIN_BOOTSTRAP !== 'true' || env.NODE_ENV === 'test') {
    throw new Error('Admin bootstrap is disabled. Explicitly enable it in a trusted environment.')
  }

  const input = adminInputSchema.parse({
    name: process.env.BOOTSTRAP_ADMIN_NAME,
    email: process.env.BOOTSTRAP_ADMIN_EMAIL,
    phone: process.env.BOOTSTRAP_ADMIN_PHONE,
    password: process.env.BOOTSTRAP_ADMIN_PASSWORD,
  })

  await connectDatabase()

  if (await User.exists({ role: 'admin' })) {
    throw new Error('An administrator already exists; bootstrap is one-time only.')
  }
  if (await User.exists({ email: input.email })) {
    throw new Error('That email is already assigned to an account.')
  }

  const passwordHash = await bcrypt.hash(input.password, env.BCRYPT_SALT_ROUNDS)
  await User.create({ ...input, passwordHash, role: 'admin' })
  console.log('Initial FairReturn administrator created.')
}

bootstrapAdmin()
  .catch(error => {
    console.error(error instanceof z.ZodError
      ? 'Admin bootstrap input is invalid. Check the required environment variables.'
      : error.message)
    process.exitCode = 1
  })
  .finally(disconnectDatabase)
