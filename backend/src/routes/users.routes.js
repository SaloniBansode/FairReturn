import { Router } from 'express'
import { createUnavailableController } from '../controllers/operationController.js'
import { authenticate, authorizeRoles } from '../middleware/auth.js'
import { validateRequest } from '../middleware/validateRequest.js'
import { idParamSchema } from '../validators/requestSchemas.js'

const router = Router()
router.use(authenticate, authorizeRoles('admin'))
router.get('/', createUnavailableController('User', 'listing'))
router.get('/:id', validateRequest(idParamSchema, 'params'), createUnavailableController('User', 'lookup'))
router.patch('/:id', validateRequest(idParamSchema, 'params'), createUnavailableController('User', 'update'))

export default router
