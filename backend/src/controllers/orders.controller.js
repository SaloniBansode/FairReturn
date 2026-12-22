import { createOrder as createOrderService, getOrder as getOrderService, listOrders as listOrdersService, updateOrderStatus as updateOrderStatusService } from '../services/orders.service.js'
import { successResponse } from '../utils/apiResponse.js'

export async function listOrders(request, response) {
  const orders = await listOrdersService(request.authUser)
  return successResponse(response, 200, { orders })
}

export async function getOrder(request, response) {
  const order = await getOrderService(request.validatedParams.id, request.authUser)
  return successResponse(response, 200, { order })
}

export async function createOrder(request, response) {
  const order = await createOrderService(request.authUser.id, request.validatedBody)
  return successResponse(response, 201, { order }, 'Order placed')
}

export async function updateOrderStatus(request, response) {
  const order = await updateOrderStatusService(
    request.validatedParams.id,
    request.authUser,
    request.validatedBody.orderStatus,
  )
  return successResponse(response, 200, { order }, 'Order status updated')
}
