import { getDashboardSummary as getDashboardSummaryService } from '../services/dashboard.service.js'
import { successResponse } from '../utils/apiResponse.js'

export async function getDashboardSummary(request, response) {
  const summary = await getDashboardSummaryService(request.authUser)
  return successResponse(response, 200, { summary })
}
