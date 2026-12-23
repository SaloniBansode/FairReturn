import {
  createReturnRequest as createReturnRequestService,
  getReturnRequest as getReturnRequestService,
  listReturnRequests as listReturnRequestsService,
  updateReturnRequestStatus as updateReturnRequestStatusService,
} from '../services/returns.service.js'
import { successResponse } from '../utils/apiResponse.js'

export async function listReturnRequests(request, response) {
  const returnRequests = await listReturnRequestsService(request.authUser)
  return successResponse(response, 200, { returnRequests })
}

export async function createReturnRequest(request, response) {
  const returnRequest = await createReturnRequestService(request.authUser, request.validatedBody)
  return successResponse(response, 201, { returnRequest }, 'Return request submitted')
}

export async function getReturnRequest(request, response) {
  const returnRequest = await getReturnRequestService(request.validatedParams.id, request.authUser)
  return successResponse(response, 200, { returnRequest })
}

export async function updateReturnRequestStatus(request, response) {
  const returnRequest = await updateReturnRequestStatusService(
    request.validatedParams.id,
    request.authUser,
    request.validatedBody.returnStatus,
  )
  return successResponse(response, 200, { returnRequest }, 'Return request status updated')
}
