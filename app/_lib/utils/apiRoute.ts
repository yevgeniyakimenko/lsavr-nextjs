import { checkRateLimit, type RateLimitedRoute } from '@/_lib/utils/rateLimit'
import { type RouteHandler, withErrorHandling } from '@/_lib/utils/routeHandler'

/**
 * Wraps an API route handler with its rate limit from RATE_LIMITS and error
 * handling. Use it for every API route.
 */
export function apiRoute(
  route: RateLimitedRoute,
  handler: RouteHandler,
): RouteHandler {
  return withErrorHandling(
    route,
    async (req) => (await checkRateLimit(route, req)) ?? handler(req),
  )
}
