import { Router } from 'express'
import { getCurrentUser, login, logout, register, updateCurrentUser } from '../controllers/auth.controller.js'
import { authenticate } from '../middleware/auth.js'
import { validateRequest } from '../middleware/validateRequest.js'
import { createUnavailableController } from '../controllers/operationController.js'
import { forgotPasswordSchema, loginSchema, profileUpdateSchema, registerSchema } from '../validators/requestSchemas.js'

const router = Router()
router.post('/register', validateRequest(registerSchema), register)
router.post('/login', validateRequest(loginSchema), login)
router.post('/forgot-password', validateRequest(forgotPasswordSchema), createUnavailableController('Password recovery', 'email delivery'))
router.post('/logout', authenticate, logout)
router.get('/me', authenticate, getCurrentUser)
router.patch('/me', authenticate, validateRequest(profileUpdateSchema), updateCurrentUser)

export default router
