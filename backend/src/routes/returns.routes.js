import { Router } from 'express'
import {
  createReturnRequest,
  getReturnRequest,
  listReturnRequests,
  updateReturnRequestStatus,
} from '../controllers/returns.controller.js'
import { authenticate, authorizeRoles } from '../middleware/auth.js'
import { validateRequest } from '../middleware/validateRequest.js'
import {
  objectIdParamSchema,
  returnRequestCreateSchema,
  returnStatusUpdateSchema,
} from '../validators/requestSchemas.js'

const router = Router()
router.use(authenticate, authorizeRoles('customer', 'seller', 'inspector', 'admin'))
router.get('/', listReturnRequests)
router.post(
  '/',
  authorizeRoles('customer'),
  validateRequest(returnRequestCreateSchema),
  createReturnRequest,
)
router.get('/:id', validateRequest(objectIdParamSchema, 'params'), getReturnRequest)
router.patch(
  '/:id/status',
  authorizeRoles('seller'),
  validateRequest(objectIdParamSchema, 'params'),
  validateRequest(returnStatusUpdateSchema),
  updateReturnRequestStatus,
)

export default router
