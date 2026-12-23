import { z } from 'zod'

const passwordSchema = z.string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password is too long')
  .refine(password => Buffer.byteLength(password, 'utf8') <= 72, 'Password is too long')

export const registerSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().toLowerCase().email().max(254),
  phone: z.string().trim().min(7).max(32).regex(/^[+()\d.\s-]+$/),
  password: passwordSchema,
  confirmPassword: z.string(),
  role: z.enum(['customer', 'seller', 'inspector', 'admin']).default('customer'),
}).strict().superRefine((data, context) => {
  if (data.password !== data.confirmPassword) {
    context.addIssue({
      code: 'custom',
      path: ['confirmPassword'],
      message: 'Passwords do not match',
    })
  }
})

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(1).max(72)
    .refine(password => Buffer.byteLength(password, 'utf8') <= 72, 'Password is too long'),
}).strict()

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
}).strict()

const addressSchema = z.object({
  line1: z.string().trim().max(160).optional(),
  line2: z.string().trim().max(160).optional(),
  city: z.string().trim().max(100).optional(),
  region: z.string().trim().max(100).optional(),
  postalCode: z.string().trim().max(24).optional(),
  country: z.string().trim().max(100).optional(),
}).strict()

export const profileUpdateSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  phone: z.string().trim().max(32).regex(/^[+()\d.\s-]*$/)
    .refine(phone => phone.length === 0 || phone.length >= 7, 'Enter a valid phone number')
    .optional(),
  address: addressSchema.optional(),
}).strict().refine(data => Object.keys(data).length > 0, 'At least one profile field is required')

export const idParamSchema = z.object({
  id: z.string().trim().min(1).max(128),
})

const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid identifier')
const productStatusSchema = z.enum(['draft', 'active', 'inactive', 'archived'])
const imageUrlSchema = z.string().trim().url().max(2048).refine(value => {
  const protocol = new URL(value).protocol
  return protocol === 'http:' || protocol === 'https:'
}, 'Images must use HTTP or HTTPS')

const productFields = {
  name: z.string().trim().min(1).max(180),
  description: z.string().trim().max(5000),
  category: z.string().trim().min(1).max(100),
  SKU: z.string().trim().min(1).max(80).regex(/^[a-zA-Z0-9._-]+$/),
  price: z.number().finite().min(0).max(100000000).multipleOf(0.01),
  stock: z.number().int().min(0).max(2147483647),
  images: z.array(imageUrlSchema).max(10),
  status: productStatusSchema,
}

export const productCreateSchema = z.object({
  name: productFields.name,
  description: productFields.description.default(''),
  category: productFields.category,
  SKU: productFields.SKU,
  price: productFields.price,
  stock: productFields.stock,
  images: productFields.images.default([]),
  status: productFields.status.default('active'),
  sellerId: objectIdSchema.optional(),
}).strict()

export const productUpdateSchema = z.object(productFields)
  .partial()
  .strict()
  .refine(value => Object.keys(value).length > 0, 'At least one product field is required')

export const orderCreateSchema = z.object({
  products: z.array(z.object({
    productId: objectIdSchema,
    quantity: z.number().int().min(1).max(1000),
  }).strict()).min(1).max(50),
}).strict()

export const orderStatusSchema = z.object({
  orderStatus: z.enum(['pending', 'confirmed', 'shipped', 'delivered', 'cancelled']),
}).strict()

export const returnRequestCreateSchema = z.object({
  orderId: objectIdSchema,
  productId: objectIdSchema,
  reason: z.enum([
    'wrong_size',
    'wrong_product',
    'damaged',
    'defective',
    'missing_accessories',
    'not_as_described',
    'change_of_mind',
    'other',
  ]),
  description: z.string().trim().max(5000).optional().default(''),
}).strict()

export const returnStatusUpdateSchema = z.object({
  returnStatus: z.enum(['under_review', 'approved', 'rejected']),
}).strict()

export const objectIdParamSchema = z.object({
  id: objectIdSchema,
})
