import axios from 'axios'

/** The message the API sent with an error, or the fallback */
export function getErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error) && error.response?.data?.error) {
    return error.response.data.error as string
  }
  return fallback
}

export const isNotFound = (error: unknown) =>
  axios.isAxiosError(error) && error.response?.status === 404

export const isRateLimited = (error: unknown) =>
  axios.isAxiosError(error) && error.response?.status === 429

/** How long the server asked to wait, or null if it did not say */
export function getRetryAfterMs(error: unknown): number | null {
  if (!axios.isAxiosError(error)) return null
  const seconds = Number(error.response?.headers?.['retry-after'])
  return Number.isFinite(seconds) && seconds > 0 ? seconds * 1000 : null
}

/** What to tell the user if a request was rate limited; null if it was not */
export function getRateLimitMessage(error: unknown): string | null {
  return isRateLimited(error)
    ? getErrorMessage(
        error,
        'Too many requests from your network. Please wait a minute and try again.',
      )
    : null
}
