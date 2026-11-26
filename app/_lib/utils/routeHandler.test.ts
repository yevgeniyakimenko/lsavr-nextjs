import Joi from 'joi'
import { notFound } from 'next/navigation'
import { NextRequest } from 'next/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { parseBody, withErrorHandling } from './routeHandler'

function jsonRequest(body: string | null) {
  return new NextRequest('http://localhost/api/test', {
    method: 'POST',
    body,
  })
}

describe('withErrorHandling', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('passes the response through', async () => {
    const handler = withErrorHandling('POST /api/test', async () =>
      Response.json({ ok: true }),
    )
    const res = await handler(jsonRequest(null))
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ ok: true })
  })

  it('logs a thrown error and answers 500', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const error = new Error('boom')
    const handler = withErrorHandling('POST /api/test', async () => {
      throw error
    })
    const res = await handler(jsonRequest(null))
    expect(res.status).toBe(500)
    expect(await res.json()).toEqual({ error: 'Internal Server Error' })
    expect(log).toHaveBeenCalledWith('Error in POST /api/test:', error)
  })

  it('rethrows errors Next.js uses for control flow', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const handler = withErrorHandling('POST /api/test', async () => {
      notFound()
    })
    await expect(handler(jsonRequest(null))).rejects.toThrow()
    expect(log).not.toHaveBeenCalled()
  })
})

describe('parseBody', () => {
  const schema = Joi.object<{ name: string; mode: string }>({
    name: Joi.string().trim().required().messages({ '*': 'Bad name' }),
    mode: Joi.string().valid('a', 'b').default('a'),
  })
    .unknown()
    .messages({ '*': 'Bad body' })

  it('returns the converted value, with defaults and unknown keys', async () => {
    const result = await parseBody(
      jsonRequest('{"name":"  x  ","extra":1}'),
      schema,
    )
    expect(result.value).toEqual({ name: 'x', mode: 'a', extra: 1 })
    expect(result.response).toBeUndefined()
  })

  it.each([
    ['not JSON', '{', 'Bad body'],
    ['no body', null, 'Bad body'],
    ['JSON null', 'null', 'Bad body'],
    ['an array', '[]', 'Bad body'],
    ['a missing field', '{}', 'Bad name'],
    ['a wrong type', '{"name":5}', 'Bad name'],
    ['an unlisted value', '{"name":"x","mode":"c"}', 'Bad body'],
  ])('answers 400 for %s', async (_case, body, message) => {
    const result = await parseBody(jsonRequest(body), schema)
    expect(result.value).toBeUndefined()
    expect(result.response?.status).toBe(400)
    expect(await result.response?.json()).toEqual({ error: message })
  })
})
