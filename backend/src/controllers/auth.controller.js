import { loginUser, registerUser, revokeUserTokens, updateUserProfile } from '../services/auth.service.js'
import { successResponse } from '../utils/apiResponse.js'

export async function register(request, response) {
  const result = await registerUser(request.validatedBody)
  return successResponse(response, 201, result, 'Account created')
}

export async function login(request, response) {
  const result = await loginUser(request.validatedBody)
  return successResponse(response, 200, result, 'Signed in')
}

export function getCurrentUser(request, response) {
  return successResponse(response, 200, { user: request.authUser.toJSON() })
}

export async function updateCurrentUser(request, response) {
  const user = await updateUserProfile(request.authUser.id, request.validatedBody)
  return successResponse(response, 200, { user }, 'Profile updated')
}

export async function logout(request, response) {
  const result = await revokeUserTokens(request.authUser.id)
  return successResponse(response, 200, result, 'Signed out')
}
