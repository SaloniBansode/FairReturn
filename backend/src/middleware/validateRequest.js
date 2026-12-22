import { ApiError } from '../utils/ApiError.js'

export function validateRequest(schema, source = 'body') {
  return (request, _response, next) => {
    const result = schema.safeParse(request[source])

    if (!result.success) {
      next(new ApiError(400, 'Request validation failed', result.error.issues.map(issue => ({
        path: issue.path.join('.'),
        message: issue.message,
      }))))
      return
    }

    request[`validated${source[0].toUpperCase()}${source.slice(1)}`] = result.data
    next()
  }
}
