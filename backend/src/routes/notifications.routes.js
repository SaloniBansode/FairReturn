import { Router } from 'express'
import { createUnavailableController } from '../controllers/operationController.js'
import { authenticate } from '../middleware/auth.js'

const router = Router()
router.use(authenticate)
router.get('/', createUnavailableController('Notification', 'listing'))
router.patch('/:id/read', createUnavailableController('Notification', 'update'))

export default router
