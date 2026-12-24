import { Router } from 'express'
import { getDashboardSummary } from '../controllers/dashboard.controller.js'
import { authenticate, authorizeRoles } from '../middleware/auth.js'

const router = Router()
router.get('/', authenticate, authorizeRoles('customer', 'seller', 'admin'), getDashboardSummary)

export default router
