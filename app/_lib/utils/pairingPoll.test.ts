import { AxiosError, type AxiosResponse } from 'axios'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PAIRING_POLL_INTERVAL_MS, PAIRING_TTL_MS } from './pairing'
import { startPairingPoll } from './pairingPoll'

const INTERVAL = PAIRING_POLL_INTERVAL_MS

function httpError(status: number, retryAfter?: string) {
  const headers = retryAfter ? { 'retry-after': retryAfter } : {}
  const response = { status, headers, data: {} } as unknown as AxiosResponse
  return new AxiosError('failed', undefined, undefined, undefined, response)
}

function start(msLeft = PAIRING_TTL_MS) {
  const poll = vi.fn<() => Promise<string | null>>().mockResolvedValue(null)
  const onResult = vi.fn()
  const onExpired = vi.fn()
  const onRateLimitedChange = vi.fn()
  const stop = startPairingPoll({
    deadline: Date.now() + msLeft,
    poll,
    onResult,
    onExpired,
    onRateLimitedChange,
  })
  return { poll, onResult, onExpired, onRateLimitedChange, stop }
}

const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms)

describe('startPairingPoll', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('polls at the interval until there is a result', async () => {
    const t = start()
    await pass(INTERVAL * 3)
    expect(t.poll).toHaveBeenCalledTimes(3)
    t.poll.mockResolvedValue('approved')
    await pass(INTERVAL)
    expect(t.onResult).toHaveBeenCalledExactlyOnceWith('approved')
    await pass(60_000)
    expect(t.poll).toHaveBeenCalledTimes(4)
  })

  it('expires shortly after the deadline, or at once on 404', async () => {
    const late = start(0)
    await pass(10_000)
    expect(late.onExpired).not.toHaveBeenCalled()
    await pass(INTERVAL)
    expect(late.onExpired).toHaveBeenCalledOnce()

    const gone = start()
    gone.poll.mockRejectedValue(httpError(404))
    await pass(INTERVAL)
    expect(gone.onExpired).toHaveBeenCalledOnce()
  })

  it.each([new Error('offline'), httpError(500)])(
    'keeps polling, slower, after %s',
    async (error) => {
      const t = start()
      t.poll.mockRejectedValueOnce(error)
      await pass(INTERVAL * 3 - 1)
      expect(t.poll).toHaveBeenCalledTimes(1)
      await pass(1)
      expect(t.poll).toHaveBeenCalledTimes(2)
      expect(t.onRateLimitedChange).not.toHaveBeenCalled()
    },
  )

  it.each([
    ['30', 30_000],
    ['1', INTERVAL],
    ['3600', 60_000],
    [undefined, INTERVAL * 2],
  ])(
    'on 429 with Retry-After %s waits %d ms, then goes on',
    async (retryAfter, wait) => {
      const t = start()
      t.poll.mockRejectedValueOnce(httpError(429, retryAfter))
      await pass(INTERVAL + wait - 1)
      expect(t.poll).toHaveBeenCalledTimes(1)
      expect(t.onRateLimitedChange.mock.calls).toEqual([[true]])
      await pass(1)
      expect(t.poll).toHaveBeenCalledTimes(2)
      expect(t.onRateLimitedChange.mock.calls).toEqual([[true], [false]])
      expect(t.onExpired).not.toHaveBeenCalled()
    },
  )

  it('finds an approval made during a wait that outlasts the countdown', async () => {
    const t = start(5000)
    t.poll
      .mockRejectedValueOnce(httpError(429, '30'))
      // Failing once more must not bring the early cutoff back
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce('approved')
    await pass(INTERVAL + 30_000 + INTERVAL * 2)
    expect(t.onExpired).not.toHaveBeenCalled()
    expect(t.onResult).toHaveBeenCalledOnce()
  })

  it('gives up on 429 once even an approved code would be gone', async () => {
    const t = start(0)
    t.poll.mockRejectedValue(httpError(429, '60'))
    await pass(PAIRING_TTL_MS)
    expect(t.onExpired).not.toHaveBeenCalled()
    await pass(60_000)
    expect(t.onExpired).toHaveBeenCalledOnce()
  })

  it('does nothing more once stopped, even during a request', async () => {
    const t = start()
    let answer: (value: string) => void = () => {}
    t.poll.mockReturnValue(
      new Promise((resolve) => {
        answer = resolve
      }),
    )
    await pass(INTERVAL)
    t.stop()
    answer('approved')
    await pass(60_000)
    expect(t.onResult).not.toHaveBeenCalled()
    expect(t.poll).toHaveBeenCalledOnce()
  })
})
