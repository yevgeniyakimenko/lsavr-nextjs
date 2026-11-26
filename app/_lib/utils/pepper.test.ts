import { afterEach, describe, expect, it, vi } from 'vitest'
import getHash from './getHash'
import { getPepper } from './pepper'

describe('getPepper', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('returns the configured pepper', () => {
    vi.stubEnv('PEPPER', 'secret-pepper')
    expect(getPepper()).toBe('secret-pepper')
  })

  it.each([undefined, '', '   '])('refuses a missing pepper (%j)', (value) => {
    vi.stubEnv('PEPPER', value)
    expect(() => getPepper()).toThrow(/PEPPER is not set/)
    expect(() => getHash('127.0.0.1')).toThrow(/PEPPER is not set/)
  })

  it('makes hashes depend on the pepper', () => {
    vi.stubEnv('PEPPER', 'one')
    const a = getHash('127.0.0.1')
    vi.stubEnv('PEPPER', 'two')
    expect(getHash('127.0.0.1')).not.toBe(a)
  })
})
