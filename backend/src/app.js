import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { rateLimit } from 'express-rate-limit'
import { corsOrigins } from './config/env.js'
import { getDatabaseStatus } from './config/database.js'
import apiRoutes from './routes/api.routes.js'
import { errorHandler } from './middleware/errorHandler.js'
import { notFoundHandler } from './middleware/notFound.js'
import { successResponse } from './utils/apiResponse.js'

export function createApp() {
  const app = express()

  app.use(helmet())
  app.use(cors({
    origin(origin, callback) {
      if (!origin || corsOrigins.includes(origin)) return callback(null, true)
      return callback(new Error('Origin not allowed by CORS'))
    },
    credentials: true,
  }))
  app.use(express.json({ limit: '1mb' }))
  app.use(express.urlencoded({ extended: true, limit: '1mb' }))
  app.use(
    '/api',
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 300,
      standardHeaders: 'draft-7',
      legacyHeaders: false,
      handler: (_request, response) => {
        return response.status(429).json({
          success: false,
          error: { message: 'Too many requests. Please try again later.' },
        })
      },
    }),
  )

  app.get('/api/health', (_request, response) => {
    return successResponse(response, 200, {
      status: 'ok',
      service: 'FairReturn API',
      database: { status: getDatabaseStatus() },
      timestamp: new Date().toISOString(),
    })
  })

  app.use('/api', apiRoutes)
  app.use(notFoundHandler)
  app.use(errorHandler)

  return app
}
