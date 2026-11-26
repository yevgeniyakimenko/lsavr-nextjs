export type PresencePhase = 'idle' | 'entering' | 'exiting'

export type PresenceEntry<T> = { item: T; phase: PresencePhase }

/**
 * Merges the next list of items into the rendered entries: new items are
 * marked as entering, and removed items are kept as exiting at their previous
 * position (after the nearest earlier entry that is still rendered), so they
 * can animate out before being dropped.
 */
export function mergePresence<T>(
  prev: PresenceEntry<T>[],
  next: T[],
  getKey: (item: T) => string,
): PresenceEntry<T>[] {
  const prevByKey = new Map(prev.map((entry) => [getKey(entry.item), entry]))
  const nextKeys = new Set(next.map(getKey))

  const result: PresenceEntry<T>[] = next.map((item) => {
    const previous = prevByKey.get(getKey(item))
    const phase =
      !previous || previous.phase === 'exiting' ? 'entering' : previous.phase
    return { item, phase }
  })

  prev.forEach((entry, index) => {
    if (nextKeys.has(getKey(entry.item))) return

    let insertAt = 0
    for (let i = index - 1; i >= 0; i--) {
      const predecessorKey = getKey(prev[i].item)
      const at = result.findIndex((e) => getKey(e.item) === predecessorKey)
      if (at !== -1) {
        insertAt = at + 1
        break
      }
    }
    result.splice(insertAt, 0, { item: entry.item, phase: 'exiting' })
  })

  return result
}
