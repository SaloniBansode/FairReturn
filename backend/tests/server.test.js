import { afterEach, describe, expect, it, vi } from 'vitest'
import { startServer } from '../src/server.js'

describe('backend startup', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('starts the API and reports disconnected database status when MongoDB is unavailable', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.spyOn(console, 'log').mockImplementation(() => {})
    const server = await startServer({
      port: 0,
      databaseConnector: async () => {
        throw new Error('test connection failure')
      },
    })

    try {
      const { port } = server.address()
      const response = await fetch(`http://127.0.0.1:${port}/api/health`)
      const body = await response.json()

      expect(response.status).toBe(200)
      expect(body.data.database.status).toBe('disconnected')
    } finally {
      await new Promise((resolve, reject) => {
        server.close(error => error ? reject(error) : resolve())
      })
    }
  })
})
