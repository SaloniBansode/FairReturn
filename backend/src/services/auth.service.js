import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import { User } from '../models/index.js'
import { ApiError } from '../utils/ApiError.js'

function createAccessToken(user) {
  return jwt.sign(
    { sub: user.id, authTokenVersion: user.authTokenVersion },
    env.JWT_SECRET,
    { algorithm: 'HS256', expiresIn: env.JWT_EXPIRES_IN },
  )
}

function authenticationResult(user) {
  return { user: user.toJSON(), token: createAccessToken(user) }
}

export async function registerUser(input) {
  if (input.role === 'admin') {
    throw new ApiError(403, 'Admin accounts must be created through the administrative bootstrap process')
  }

  const passwordHash = await bcrypt.hash(input.password, env.BCRYPT_SALT_ROUNDS)
  let user
  try {
    user = await User.create({
      name: input.name,
      email: input.email,
      phone: input.phone,
      passwordHash,
      role: input.role,
    })
  } catch (error) {
    if (error.code === 11000 && error.keyPattern?.email) {
      throw new ApiError(409, 'An account with that email already exists')
    }
    throw error
  }

  return authenticationResult(user)
}

export async function loginUser({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash +authTokenVersion')
  const passwordMatches = user
    ? await bcrypt.compare(password, user.passwordHash)
    : await bcrypt.compare(password, '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy')

  if (!user || !user.isActive || !passwordMatches) {
    throw new ApiError(401, 'Invalid email or password')
  }

  return authenticationResult(user)
}

export async function updateUserProfile(userId, changes) {
  const user = await User.findByIdAndUpdate(
    userId,
    { $set: changes },
    { returnDocument: 'after', runValidators: true },
  )

  if (!user || !user.isActive) {
    throw new ApiError(401, 'User account is unavailable')
  }

  return user.toJSON()
}

export async function revokeUserTokens(userId) {
  const user = await User.findByIdAndUpdate(
    userId,
    { $inc: { authTokenVersion: 1 } },
    { returnDocument: 'after', runValidators: true },
  )

  if (!user || !user.isActive) {
    throw new ApiError(401, 'User account is unavailable')
  }

  return { tokenRevoked: true }
}
