export const DUPLICATE_KEY = 11000

/**
 * True when an unordered bulk insert failed only because some _ids exist:
 * every other document went in and was acknowledged. Checks the error's name
 * rather than instanceof, which fails if two copies of mongodb are loaded.
 */
export function isOnlyDuplicateKeys(error: unknown): boolean {
  if (
    typeof error !== 'object' ||
    error === null ||
    (error as { name?: unknown }).name !== 'MongoBulkWriteError'
  ) {
    return false
  }
  const { writeErrors, result } = error as {
    writeErrors?: { code?: unknown } | { code?: unknown }[]
    result?: { getWriteConcernError?: () => unknown }
  }
  // Without the write concern, the inserted documents may not be durable
  if (result?.getWriteConcernError?.()) return false
  const errors = writeErrors === undefined ? [] : [writeErrors].flat()
  return (
    errors.length > 0 &&
    errors.every((writeError) => writeError.code === DUPLICATE_KEY)
  )
}
