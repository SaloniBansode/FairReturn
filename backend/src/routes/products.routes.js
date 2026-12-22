import { Router } from 'express'
import { createProduct, deleteProduct, getProduct, listProducts, updateProduct } from '../controllers/products.controller.js'
import { authenticate, authorizeRoles } from '../middleware/auth.js'
import { validateRequest } from '../middleware/validateRequest.js'
import { objectIdParamSchema, productCreateSchema, productUpdateSchema } from '../validators/requestSchemas.js'

const router = Router()
router.use(authenticate)
router.get('/', authorizeRoles('customer', 'seller', 'admin'), listProducts)
router.post('/', authorizeRoles('seller', 'admin'), validateRequest(productCreateSchema), createProduct)
router.get('/:id', authorizeRoles('customer', 'seller', 'admin'), validateRequest(objectIdParamSchema, 'params'), getProduct)
router.patch('/:id', authorizeRoles('seller', 'admin'), validateRequest(objectIdParamSchema, 'params'), validateRequest(productUpdateSchema), updateProduct)
router.delete('/:id', authorizeRoles('seller', 'admin'), validateRequest(objectIdParamSchema, 'params'), deleteProduct)

export default router
