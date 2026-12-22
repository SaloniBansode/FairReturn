import { Router } from 'express'
import { createOrder, getOrder, listOrders, updateOrderStatus } from '../controllers/orders.controller.js'
import { authenticate, authorizeRoles } from '../middleware/auth.js'
import { validateRequest } from '../middleware/validateRequest.js'
import { objectIdParamSchema, orderCreateSchema, orderStatusSchema } from '../validators/requestSchemas.js'

const router = Router()
router.use(authenticate, authorizeRoles('customer', 'seller', 'admin'))
router.get('/', listOrders)
router.post('/', authorizeRoles('customer'), validateRequest(orderCreateSchema), createOrder)
router.get('/:id', validateRequest(objectIdParamSchema, 'params'), getOrder)
router.patch('/:id/status', validateRequest(objectIdParamSchema, 'params'), validateRequest(orderStatusSchema), updateOrderStatus)

export default router
