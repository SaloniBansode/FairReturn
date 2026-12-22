import { Router } from 'express'
import { createUnavailableController } from '../controllers/operationController.js'
import { authenticate, authorizeRoles } from '../middleware/auth.js'

const router = Router()
router.use(authenticate, authorizeRoles('customer', 'seller', 'inspector', 'admin'))
router.get('/', createUnavailableController('Return request', 'listing'))
router.post('/', createUnavailableController('Return request', 'creation'))
router.get('/:id', createUnavailableController('Return request', 'lookup'))
router.post('/:id/appeal', createUnavailableController('Return appeal', 'creation'))

export default router
