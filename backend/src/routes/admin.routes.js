import { Router } from 'express'
import { createUnavailableController } from '../controllers/operationController.js'
import { authenticate, authorizeRoles } from '../middleware/auth.js'

const router = Router()
router.use(authenticate, authorizeRoles('admin'))
router.get('/overview', createUnavailableController('Admin overview', 'retrieval'))
router.get('/audit-logs', createUnavailableController('Audit log', 'listing'))
router.patch('/users/:id/role', createUnavailableController('User role', 'update'))

export default router
