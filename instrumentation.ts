import { getPepper } from '@/_lib/utils/pepper'

/**
 * Runs once when a server instance starts (including serverless cold starts),
 * before it handles requests: refuse to start without required secrets.
 */
export function register() {
  try {
    getPepper()
  } catch (error) {
    console.error(`\n${error instanceof Error ? error.message : error}\n`)
    // Exit, so process managers and health checks see a failed start
    // instead of a server that answers every request with 500
    if (process.env.NEXT_RUNTIME === 'nodejs') process.exit(1)
    throw error
  }
}
