import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'
import { env } from '../config/env.js'
import { User } from '../models/index.js'
import { ApiError } from '../utils/ApiError.js'

export async function authenticate(request, _response, next) {
  const authorization = request.get('authorization')
  const match = authorization?.match(/^Bearer ([^\s]+)$/i)

  if (!match) {
    return next(new ApiError(401, 'Authentication required'))
  }

  let claims
  try {
    claims = jwt.verify(match[1], env.JWT_SECRET, { algorithms: ['HS256'] })
  } catch (error) {
    const message = error.name === 'TokenExpiredError'
      ? 'Access token expired'
      : 'Invalid access token'
    return next(new ApiError(401, message))
  }

  if (
    !claims
    || typeof claims !== 'object'
    || typeof claims.sub !== 'string'
    || !mongoose.isValidObjectId(claims.sub)
    || !Number.isSafeInteger(claims.authTokenVersion)
    || claims.authTokenVersion < 0
  ) {
    return next(new ApiError(401, 'Invalid access token'))
  }

  try {
    const user = await User.findById(claims.sub).select('+authTokenVersion')
    if (!user || !user.isActive || user.authTokenVersion !== claims.authTokenVersion) {
      return next(new ApiError(401, 'Invalid access token'))
    }

    request.authUser = user
    return next()
  } catch (error) {
    return next(error)
  }
}

export function authorizeRoles(...roles) {
  return (request, _response, next) => {
    if (!request.authUser) return next(new ApiError(401, 'Authentication required'))
    if (!roles.includes(request.authUser.role)) {
      return next(new ApiError(403, 'You are not authorized to access this resource'))
    }
    return next()
  }
}
