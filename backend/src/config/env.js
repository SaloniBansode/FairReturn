import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'
import { z } from 'zod'

dotenv.config({
  path: resolve(dirname(fileURLToPath(import.meta.url)), '../../.env'),
})

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  JWT_EXPIRES_IN: z.string().regex(/^\d+[smhd]$/, 'JWT_EXPIRES_IN must be seconds, minutes, hours, or days').default('1h'),
  BCRYPT_SALT_ROUNDS: z.coerce.number().int().min(10).max(14).default(12),
  MONGODB_URI: z.string()
    .trim()
    .regex(/^mongodb(?:\+srv)?:\/\//, 'MONGODB_URI must be a MongoDB connection string')
    .optional(),
})

const parsed = envSchema.safeParse(process.env)

if (!parsed.success) {
  throw new Error(`Invalid environment configuration: ${parsed.error.issues.map(issue => issue.path.join('.')).join(', ')}`)
}

export const env = parsed.data

export const corsOrigins = env.CORS_ORIGIN
  .split(',')
  .map(origin => origin.trim())
  .filter(Boolean)
