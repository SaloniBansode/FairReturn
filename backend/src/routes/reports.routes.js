import { Router } from 'express'
import { createUnavailableController } from '../controllers/operationController.js'
import { authenticate, authorizeRoles } from '../middleware/auth.js'

const router = Router()
router.use(authenticate, authorizeRoles('seller', 'admin'))
router.get('/summary', createUnavailableController('Report', 'generation'))
router.get('/returns', createUnavailableController('Return report', 'generation'))

export default router
