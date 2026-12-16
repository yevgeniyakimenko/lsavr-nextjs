import { getRetryAfterMs, isNotFound, isRateLimited } from './apiErrors'
import { PAIRING_POLL_INTERVAL_MS, PAIRING_TTL_MS } from './pairing'

// Polling continues this long past the countdown, so an approval made in the
// last seconds (or a slightly fast clock) is not missed; the server decides
const EXPIRY_GRACE_MS = 10_000

/** Never leave a waiting device idle longer than this, whatever the server asks */
const MAX_RETRY_WAIT_MS = 60_000

function getRetryDelay(error: unknown): number {
  // Network blips should not end the pairing; keep trying, a little slower
  const fallback = PAIRING_POLL_INTERVAL_MS * 2
  if (!isRateLimited(error)) return fallback
  const wait = getRetryAfterMs(error) ?? fallback
  return Math.min(Math.max(wait, PAIRING_POLL_INTERVAL_MS), MAX_RETRY_WAIT_MS)
}

/**
 * Polls until `poll` returns a result (null means still waiting) or the code
 * expires. Returns a function that stops it without calling anything back.
 */
export function startPairingPoll<T>({
  deadline,
  poll,
  onResult,
  onExpired,
  onRateLimitedChange,
}: {
  /** When the countdown ends, by the client's clock */
  deadline: number
  poll: () => Promise<T | null>
  onResult: (result: T) => void
  onExpired: () => void
  onRateLimitedChange: (isRateLimited: boolean) => void
}): () => void {
  let isStopped = false
  let wasRateLimited = false
  let cutoff = deadline + EXPIRY_GRACE_MS
  let timer: ReturnType<typeof setTimeout>

  const run = async () => {
    let delay = PAIRING_POLL_INTERVAL_MS
    let limited = false
    try {
      const result = await poll()
      if (isStopped) return
      if (result !== null) return onResult(result)
      cutoff = deadline + EXPIRY_GRACE_MS
    } catch (error) {
      if (isStopped) return
      if (isNotFound(error)) return onExpired()
      limited = isRateLimited(error)
      // A limited request was not looked at, so the code may have been
      // approved in time, which extends it by PAIRING_TTL_MS. Give up only
      // after that, unless a later poll gets an answer.
      if (limited) cutoff = deadline + PAIRING_TTL_MS
      delay = getRetryDelay(error)
    }
    if (Date.now() > cutoff) return onExpired()
    if (limited !== wasRateLimited) {
      wasRateLimited = limited
      onRateLimitedChange(limited)
    }
    timer = setTimeout(run, delay)
  }

  timer = setTimeout(run, PAIRING_POLL_INTERVAL_MS)
  return () => {
    isStopped = true
    clearTimeout(timer)
  }
}
