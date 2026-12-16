import type Joi from 'joi'
import { unstable_rethrow } from 'next/navigation'
import { type NextRequest, NextResponse } from 'next/server'

export type RouteHandler = (req: NextRequest) => Promise<Response>

/**
 * Wraps a route handler so an unexpected error is logged under the given
 * label (e.g. 'POST /api/pair') and answered with a generic 500. Errors
 * Next.js throws for its own control flow are rethrown, not answered.
 */
export function withErrorHandling(
  label: string,
  handler: RouteHandler,
): RouteHandler {
  return async (req) => {
    try {
      return await handler(req)
    } catch (error) {
      unstable_rethrow(error)
      console.error(`Error in ${label}:`, error)
      return NextResponse.json(
        { error: 'Internal Server Error' },
        { status: 500 },
      )
    }
  }
}

type ParsedBody<T> =
  | { value: T; response?: undefined }
  | { value?: undefined; response: NextResponse }

/**
 * Reads the JSON body and validates it against the schema. On failure,
 * returns a 400 whose error is the message of the first problem, so schemas
 * should set user-facing messages. A body that is not JSON fails like a
 * missing one: both are null, which an object schema rejects.
 */
export async function parseBody<T>(
  req: NextRequest,
  schema: Joi.ObjectSchema<T>,
): Promise<ParsedBody<T>> {
  const body: unknown = await req.json().catch(() => null)
  const { value, error } = schema.validate(body)
  if (error) {
    return {
      response: NextResponse.json({ error: error.message }, { status: 400 }),
    }
  }
  return { value }
}
