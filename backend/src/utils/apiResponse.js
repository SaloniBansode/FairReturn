export function successResponse(response, status, data, message) {
  return response.status(status).json({
    success: true,
    ...(message ? { message } : {}),
    data,
  })
}

export function errorResponse(response, status, message, details) {
  return response.status(status).json({
    success: false,
    error: {
      message,
      ...(details ? { details } : {}),
    },
  })
}
