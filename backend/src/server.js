import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { env } from './config/env.js'
import { createApp } from './app.js'
import { connectDatabase, getDatabaseStatus } from './config/database.js'

export async function startServer({
  port = env.PORT,
  databaseConnector = connectDatabase,
  app = createApp(),
} = {}) {
  try {
    await databaseConnector()
    console.log('MongoDB connected')
  } catch (error) {
    console.warn(`${error.message} API will start with database status: ${getDatabaseStatus()}`)
  }

  const server = app.listen(port)
  await new Promise((resolveListening, rejectListening) => {
    server.once('listening', resolveListening)
    server.once('error', rejectListening)
  })
  const address = server.address()
  console.log(`FairReturn API listening on http://localhost:${address.port}`)
  return server
}

const isMainModule = process.argv[1]
  && pathToFileURL(resolve(process.argv[1])).href === import.meta.url

if (isMainModule) {
  startServer().catch(() => {
    console.error('FairReturn API failed to start')
    process.exitCode = 1
  })
}
