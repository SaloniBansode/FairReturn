import { Router } from 'express'
import authRoutes from './auth.routes.js'
import usersRoutes from './users.routes.js'
import productsRoutes from './products.routes.js'
import ordersRoutes from './orders.routes.js'
import returnsRoutes from './returns.routes.js'
import inspectionsRoutes from './inspections.routes.js'
import appealsRoutes from './appeals.routes.js'
import notificationsRoutes from './notifications.routes.js'
import reportsRoutes from './reports.routes.js'
import adminRoutes from './admin.routes.js'
import dashboardRoutes from './dashboard.routes.js'

const router = Router()

router.use('/auth', authRoutes)
router.use('/users', usersRoutes)
router.use('/products', productsRoutes)
router.use('/orders', ordersRoutes)
router.use('/returns', returnsRoutes)
router.use('/inspections', inspectionsRoutes)
router.use('/appeals', appealsRoutes)
router.use('/notifications', notificationsRoutes)
router.use('/reports', reportsRoutes)
router.use('/admin', adminRoutes)
router.use('/dashboard', dashboardRoutes)

export default router
