import { getDataSource } from '@/_lib/db/dataSource'
import { DUPLICATE_KEY } from '@/_lib/db/mongoErrors'
import { RateLimit } from '@/_lib/entities/RateLimit'

/**
 * Adds one to the counter, creating it if needed, and returns the new count.
 * The increment is atomic, so requests on different server instances never
 * read the same count.
 */
export async function incrementRateLimit(
  key: string,
  expiresAt: Date,
): Promise<number> {
  const dataSource = await getDataSource()
  const counters = dataSource.getMongoRepository(RateLimit)
  const increment = () =>
    counters.findOneAndUpdate(
      { key },
      { $inc: { count: 1 }, $setOnInsert: { expiresAt } },
      { upsert: true, returnDocument: 'after' },
    )

  let counter: Awaited<ReturnType<typeof increment>>
  try {
    counter = await increment()
  } catch (error) {
    // Two first requests can both try to create the counter. The one that
    // fails finds it on a second try.
    if ((error as { code?: unknown } | null)?.code !== DUPLICATE_KEY) {
      throw error
    }
    counter = await increment()
  }
  if (!counter) throw new Error('The rate limit counter was not returned')
  return counter.count
}
