import mongoose from 'mongoose'
import { env } from './env.js'

const connectionStates = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
}

let connectionAttempt
let intentionalDisconnect = false

mongoose.connection.on('error', () => {
  console.error('MongoDB connection error')
})

mongoose.connection.on('disconnected', () => {
  if (!intentionalDisconnect) console.warn('MongoDB disconnected')
})

export function getDatabaseStatus() {
  return connectionStates[mongoose.connection.readyState] || 'unknown'
}

export function connectDatabase({
  uri = env.MONGODB_URI,
  dbName,
  serverSelectionTimeoutMS = 5000,
} = {}) {
  if (!uri) {
    return Promise.reject(new Error('MONGODB_URI is not configured'))
  }

  if (mongoose.connection.readyState === 1) {
    return Promise.resolve(mongoose.connection)
  }

  if (connectionAttempt) return connectionAttempt

  connectionAttempt = mongoose.connect(uri, {
    ...(dbName ? { dbName } : {}),
    serverSelectionTimeoutMS,
  })
    .then(() => mongoose.connection)
    .catch(() => {
      throw new Error('Unable to connect to MongoDB. Check MONGODB_URI and database availability.')
    })
    .finally(() => {
      connectionAttempt = undefined
    })

  return connectionAttempt
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    intentionalDisconnect = true
    try {
      await mongoose.disconnect()
    } finally {
      intentionalDisconnect = false
    }
  }
}
