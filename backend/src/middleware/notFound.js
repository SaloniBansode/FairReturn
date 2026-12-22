import { errorResponse } from '../utils/apiResponse.js'

export function notFoundHandler(request, response) {
  return errorResponse(response, 404, `Route ${request.method} ${request.originalUrl} not found`)
}
