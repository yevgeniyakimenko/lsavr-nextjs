'use client'

import { useEffect, useRef } from 'react'
import { parseShareParams } from '@/_lib/utils/share'

export interface IncomingSharedData {
  link: string
  description: string
}

/**
 * Handles incoming shared links from Web Share Target (Android/PWA) or iOS Shortcut (?url=...)
 * on initial page load, and cleans the query string to prevent re-triggering on refresh.
 */
export function useShareTarget(
  onShareReceived: (data: IncomingSharedData) => void,
) {
  const onShareReceivedRef = useRef(onShareReceived)
  onShareReceivedRef.current = onShareReceived

  useEffect(() => {
    if (typeof window === 'undefined') return

    const parsed = parseShareParams(window.location.search)
    if (parsed) {
      onShareReceivedRef.current({
        link: parsed.extractedLink,
        description: parsed.extractedDesc,
      })

      // Clean query parameters from URL so refreshes don't re-trigger
      const cleanUrl = window.location.pathname + window.location.hash
      window.history.replaceState({}, '', cleanUrl)
    }
  }, [])
}
