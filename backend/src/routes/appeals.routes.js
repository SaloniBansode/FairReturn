import { Router } from 'express'
import { createUnavailableController } from '../controllers/operationController.js'
import { authenticate, authorizeRoles } from '../middleware/auth.js'

const router = Router()
router.use(authenticate, authorizeRoles('customer', 'seller', 'admin'))
router.get('/', createUnavailableController('Appeal', 'listing'))
router.post('/', createUnavailableController('Appeal', 'creation'))
router.get('/:id', createUnavailableController('Appeal', 'lookup'))

export default router
