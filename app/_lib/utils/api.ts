import { LSAVR_DEVICE_ID, X_DEVICE_ID } from '../constants'

export function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

export function writeStorage(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch {
    // Storage can be unavailable (private mode, blocked site data)
  }
}

/** Request config carrying the device ID: the given one, or the stored one */
export function getApiConfig(deviceId?: string) {
  if (typeof window === 'undefined') return {}

  return {
    headers: {
      [X_DEVICE_ID]: deviceId ?? readStorage(LSAVR_DEVICE_ID) ?? '',
    },
  }
}
