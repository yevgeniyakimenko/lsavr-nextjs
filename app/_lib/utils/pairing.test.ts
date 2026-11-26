import { describe, expect, it } from 'vitest'
import {
  buildPairingUrl,
  formatPairingCode,
  matchesCodeEnding,
  normalizePairingCode,
  PAIRING_CODE_ALPHABET,
  parsePairingInput,
  readPairingCodeFromHash,
} from './pairing'
import { generatePairingCode, generatePairingToken } from './pairingServer'

describe('normalizePairingCode', () => {
  it('accepts canonical and formatted codes', () => {
    expect(normalizePairingCode('ABCD2345')).toBe('ABCD2345')
    expect(normalizePairingCode('abcd-2345')).toBe('ABCD2345')
    expect(normalizePairingCode(' ab cd 23 45 ')).toBe('ABCD2345')
  })

  it('reads look-alike letters as digits', () => {
    expect(normalizePairingCode('OIL0-ABCD')).toBe('0110ABCD')
  })

  it('rejects wrong lengths and symbols outside the alphabet', () => {
    expect(normalizePairingCode('ABC2345')).toBeNull()
    expect(normalizePairingCode('ABCD23456')).toBeNull()
    expect(normalizePairingCode('ABCDU345')).toBeNull()
    expect(normalizePairingCode('ABCD#345')).toBeNull()
    expect(normalizePairingCode('')).toBeNull()
  })
})

describe('formatPairingCode / buildPairingUrl', () => {
  it('groups the code in fours', () => {
    expect(formatPairingCode('ABCD2345')).toBe('ABCD-2345')
  })

  it('puts the code in the fragment', () => {
    expect(buildPairingUrl('https://lsavr.test', 'ABCD2345')).toBe(
      'https://lsavr.test/#pair=ABCD-2345',
    )
  })
})

describe('readPairingCodeFromHash', () => {
  it('reads the pair parameter', () => {
    expect(readPairingCodeFromHash('#pair=ABCD-2345')).toBe('ABCD2345')
    expect(readPairingCodeFromHash('#x=1&pair=abcd2345')).toBe('ABCD2345')
  })

  it('ignores other or invalid fragments', () => {
    expect(readPairingCodeFromHash('')).toBeNull()
    expect(readPairingCodeFromHash('#top')).toBeNull()
    expect(readPairingCodeFromHash('#pair=nope')).toBeNull()
  })
})

describe('parsePairingInput', () => {
  it('accepts typed codes', () => {
    expect(parsePairingInput('abcd 2345')).toBe('ABCD2345')
  })

  it('accepts scanned pairing links', () => {
    expect(parsePairingInput(buildPairingUrl('https://a.b', 'ABCD2345'))).toBe(
      'ABCD2345',
    )
  })

  it('rejects links that carry no code', () => {
    expect(parsePairingInput('https://example.com/ABCD2345')).toBeNull()
    expect(parsePairingInput('https://example.com/#top')).toBeNull()
    expect(parsePairingInput('   ')).toBeNull()
  })
})

describe('server-side generation', () => {
  it('generates codes from the alphabet that normalize to themselves', () => {
    for (let i = 0; i < 200; i++) {
      const code = generatePairingCode()
      expect(code).toHaveLength(8)
      expect([...code].every((c) => PAIRING_CODE_ALPHABET.includes(c))).toBe(
        true,
      )
      expect(normalizePairingCode(code)).toBe(code)
    }
  })

  it('generates long unguessable tokens', () => {
    const a = generatePairingToken()
    expect(a).toMatch(/^[A-Za-z0-9_-]{43}$/)
    expect(generatePairingToken()).not.toBe(a)
  })
})

describe('matchesCodeEnding', () => {
  it('accepts the last four characters, leniently', () => {
    expect(matchesCodeEnding('2345', 'ABCD2345')).toBe(true)
    expect(matchesCodeEnding(' 23-45 ', 'ABCD2345')).toBe(true)
    expect(matchesCodeEnding('o1l1', 'ABCD0111')).toBe(true)
    expect(matchesCodeEnding('OIL0', 'ABCD0110')).toBe(true)
    expect(matchesCodeEnding('i0o1', 'ABCD1001')).toBe(true)
    expect(matchesCodeEnding('23 45', 'ABCD2345')).toBe(true)
  })

  it('rejects other lengths and other characters', () => {
    expect(matchesCodeEnding('345', 'ABCD2345')).toBe(false)
    expect(matchesCodeEnding('D2345', 'ABCD2345')).toBe(false)
    expect(matchesCodeEnding('ABCD', 'ABCD2345')).toBe(false)
    expect(matchesCodeEnding('', 'ABCD2345')).toBe(false)
    expect(matchesCodeEnding('--- ', 'ABCD2345')).toBe(false)
  })
})
