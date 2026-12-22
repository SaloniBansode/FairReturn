import { ApiError } from '../utils/ApiError.js'

export function unavailableService(resource, operation) {
  throw new ApiError(501, `${resource} ${operation} is not implemented yet`)
}
