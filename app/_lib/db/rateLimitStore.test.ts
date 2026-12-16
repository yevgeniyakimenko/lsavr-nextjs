import { randomUUID } from 'node:crypto'
import { MongoServerError } from 'mongodb'
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'

const databaseUrl = process.env.TEST_DATABASE_URL
const findOneAndUpdate = vi.fn()

// Without a test server, the repository is a mock
vi.mock(import('./dataSource'), async (importOriginal) => {
  if (process.env.TEST_DATABASE_URL) return importOriginal()
  return {
    getDataSource: async () =>
      ({ getMongoRepository: () => ({ findOneAndUpdate }) }) as never,
  }
})

const { incrementRateLimit } = await import('./rateLimitStore')

describe.skipIf(databaseUrl)('incrementRateLimit', () => {
  const expiresAt = new Date()
  const duplicateKey = new MongoServerError({ message: 'dup', code: 11000 })

  beforeEach(() => {
    findOneAndUpdate.mockReset()
  })

  it('increments and creates in one atomic operation', async () => {
    findOneAndUpdate.mockResolvedValue({ count: 3 })
    expect(await incrementRateLimit('k', expiresAt)).toBe(3)
    expect(findOneAndUpdate).toHaveBeenCalledExactlyOnceWith(
      { key: 'k' },
      { $inc: { count: 1 }, $setOnInsert: { expiresAt } },
      { upsert: true, returnDocument: 'after' },
    )
  })

  it('tries again when another request just created the counter', async () => {
    findOneAndUpdate
      .mockRejectedValueOnce(duplicateKey)
      .mockResolvedValueOnce({ count: 2 })
    expect(await incrementRateLimit('k', expiresAt)).toBe(2)
  })

  it('passes on other errors', async () => {
    findOneAndUpdate.mockRejectedValue(new Error('down'))
    await expect(incrementRateLimit('k', expiresAt)).rejects.toThrow('down')
    expect(findOneAndUpdate).toHaveBeenCalledOnce()
  })
})

describe.skipIf(!databaseUrl)('incrementRateLimit with MongoDB', async () => {
  const { getDataSource } = await import('./dataSource')
  const { RateLimit } = await import('@/_lib/entities/RateLimit')
  // A new database each run: TypeORM keeps indexes that an entity no longer
  // has, so a reused one could hide a missing index
  const url = new URL(databaseUrl ?? 'mongodb://unused')
  url.pathname = `/lsavr-test-${randomUUID()}`
  process.env.DATABASE_URL = url.href

  afterAll(async () => {
    const dataSource = await getDataSource()
    await dataSource.dropDatabase()
    await dataSource.destroy()
  })

  it('gives every concurrent request its own count', async () => {
    const expiresAt = new Date(Date.now() + 60_000)
    const counts = await Promise.all(
      Array.from({ length: 200 }, () => incrementRateLimit('k', expiresAt)),
    )
    expect(counts.sort((a, b) => a - b)).toEqual(
      Array.from({ length: 200 }, (_, i) => i + 1),
    )
  })

  it('creates a TTL index, so old counters are removed', async () => {
    const dataSource = await getDataSource()
    const indexes = await dataSource
      .getMongoRepository(RateLimit)
      .collectionIndexes()
    expect(indexes).toContainEqual(
      expect.objectContaining({ key: { expiresAt: 1 }, expireAfterSeconds: 0 }),
    )
    expect(indexes).toContainEqual(
      expect.objectContaining({ key: { key: 1 }, unique: true }),
    )
  })
})
