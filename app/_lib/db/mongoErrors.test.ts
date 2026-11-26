import { describe, expect, it } from 'vitest'
import { DUPLICATE_KEY, isOnlyDuplicateKeys } from './mongoErrors'

/** Shaped like the driver's MongoBulkWriteError */
function bulkError(codes: number[], writeConcernError?: object) {
  return {
    name: 'MongoBulkWriteError',
    writeErrors: codes.map((code) => ({ code })),
    result: { getWriteConcernError: () => writeConcernError },
  }
}

describe('isOnlyDuplicateKeys', () => {
  it('accepts a bulk error made only of duplicate keys', () => {
    expect(isOnlyDuplicateKeys(bulkError([DUPLICATE_KEY, DUPLICATE_KEY]))).toBe(
      true,
    )
  })

  it('accepts a single write error not wrapped in an array', () => {
    expect(
      isOnlyDuplicateKeys({
        name: 'MongoBulkWriteError',
        writeErrors: { code: DUPLICATE_KEY },
      }),
    ).toBe(true)
  })

  it('rejects any other write error', () => {
    expect(isOnlyDuplicateKeys(bulkError([DUPLICATE_KEY, 121]))).toBe(false)
  })

  it('rejects duplicates that come with a write concern error', () => {
    expect(isOnlyDuplicateKeys(bulkError([DUPLICATE_KEY], { code: 64 }))).toBe(
      false,
    )
  })

  it('rejects a bulk error with no write errors, and other errors', () => {
    expect(isOnlyDuplicateKeys(bulkError([]))).toBe(false)
    expect(isOnlyDuplicateKeys(new Error('network'))).toBe(false)
    expect(isOnlyDuplicateKeys({ code: DUPLICATE_KEY })).toBe(false)
    expect(isOnlyDuplicateKeys(null)).toBe(false)
  })
})
