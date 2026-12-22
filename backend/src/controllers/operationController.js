import { unavailableService } from '../services/unavailableService.js'

export function createUnavailableController(resource, operation) {
  return (_request, _response, next) => {
    try {
      unavailableService(resource, operation)
    } catch (error) {
      next(error)
    }
  }
}
