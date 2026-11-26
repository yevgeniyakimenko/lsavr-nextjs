'use client'

import { useCallback, useState } from 'react'

/**
 * Keeps the last non-null value after `value` becomes null, until `onExited`
 * is called, so an element can play its exit transition before it unmounts.
 *
 * Returns the value to render (null once fully exited), the callback to call
 * when the exit transition has finished, and an instance number that changes
 * on every reopen. Key the content with it, so a reopen during the exit
 * starts fresh instead of reviving the closing content's state.
 */
export function usePresence<T>(
  value: T | null,
): [T | null, () => void, number] {
  const [shown, setShown] = useState(value)
  const [prevValue, setPrevValue] = useState(value)
  const [instance, setInstance] = useState(0)

  if (value !== prevValue) {
    setPrevValue(value)
    if (value !== null) {
      setShown(value)
      if (prevValue === null) setInstance((i) => i + 1)
    }
  }

  const onExited = useCallback(() => setShown(null), [])

  return [value ?? shown, onExited, instance]
}
