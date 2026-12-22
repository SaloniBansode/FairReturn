import { Router } from 'express'
import { createUnavailableController } from '../controllers/operationController.js'
import { authenticate, authorizeRoles } from '../middleware/auth.js'

const router = Router()
router.use(authenticate, authorizeRoles('inspector', 'admin'))
router.get('/', createUnavailableController('Inspection', 'listing'))
router.post('/', createUnavailableController('Inspection', 'creation'))
router.get('/:id', createUnavailableController('Inspection', 'lookup'))
router.post('/:id/report', createUnavailableController('Inspection report', 'submission'))

export default router
