import { ZodError } from 'zod'
import { ApiError } from '../utils/ApiError.js'
import { errorResponse } from '../utils/apiResponse.js'

export function errorHandler(error, _request, response, next) {
  if (response.headersSent) return next(error)

  if (error instanceof ZodError) {
    return errorResponse(response, 400, 'Request validation failed', error.issues.map(issue => ({
      path: issue.path.join('.'),
      message: issue.message,
    })))
  }

  if (error instanceof SyntaxError && 'body' in error) {
    return errorResponse(response, 400, 'Malformed JSON request body')
  }

  if (error instanceof ApiError) {
    return errorResponse(response, error.status, error.message, error.details)
  }

  if (error.message === 'Origin not allowed by CORS') {
    return errorResponse(response, 403, 'Origin not allowed')
  }

  console.error(error)
  return errorResponse(response, 500, 'Internal server error')
}
