import { useSyncExternalStore } from 'react'

interface NavigatorWithUAData extends Navigator {
  userAgentData?: { platform?: string }
}

const emptySubscribe = () => () => {}
const getServerSnapshot = () => false

/**
 * Checks if the current environment is any Apple device (iOS, iPadOS, or macOS).
 */
export function isAppleDevice(customNavigator?: Navigator): boolean {
  if (!customNavigator && typeof window === 'undefined') {
    return false
  }

  const nav =
    customNavigator ??
    (typeof navigator !== 'undefined' ? navigator : undefined)

  if (!nav) {
    return false
  }

  const ua = nav.userAgent ?? ''

  // Standard iOS devices (iPhone, iPad, iPod) and macOS / desktop iPadOS (Macintosh)
  const isAppleUa = /iPhone|iPad|iPod|Macintosh/i.test(ua)

  // Defensive check against platform or userAgentData if present
  const platform =
    (nav as NavigatorWithUAData).userAgentData?.platform || nav.platform || ''
  const isApplePlatform = /^(Mac|iOS|iPhone|iPad|iPod)/i.test(platform)

  return isAppleUa || isApplePlatform
}

/**
 * Checks specifically for iOS or iPadOS mobile devices (iPhone, iPad, iPod, iPadOS desktop mode).
 */
export function isIosOrIpad(customNavigator?: Navigator): boolean {
  if (!customNavigator && typeof window === 'undefined') {
    return false
  }

  const nav =
    customNavigator ??
    (typeof navigator !== 'undefined' ? navigator : undefined)

  if (!nav) {
    return false
  }

  const ua = nav.userAgent ?? ''

  const platform =
    (nav as NavigatorWithUAData).userAgentData?.platform || nav.platform || ''

  const isIos =
    /iPhone|iPad|iPod/i.test(ua) || /^(iPhone|iPad|iPod|iOS)/i.test(platform)

  const isIpadDesktop =
    (/Macintosh/i.test(ua) || /^Mac/i.test(platform)) &&
    (nav.maxTouchPoints ?? 0) > 1

  return isIos || isIpadDesktop
}

let cachedAppleSnapshot: boolean | undefined
const getAppleSnapshot = () => {
  if (cachedAppleSnapshot === undefined) {
    cachedAppleSnapshot = isAppleDevice()
  }
  return cachedAppleSnapshot
}

let cachedIosSnapshot: boolean | undefined
const getIosSnapshot = () => {
  if (cachedIosSnapshot === undefined) {
    cachedIosSnapshot = isIosOrIpad()
  }
  return cachedIosSnapshot
}

/**
 * Hook to check if running on an Apple device (iOS, iPadOS, macOS) without SSR hydration mismatches.
 */
export function useIsAppleDevice(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    getAppleSnapshot,
    getServerSnapshot,
  )
}

/**
 * Hook to check if running specifically on iOS or iPadOS without SSR hydration mismatches.
 */
export function useIsIos(): boolean {
  return useSyncExternalStore(emptySubscribe, getIosSnapshot, getServerSnapshot)
}
