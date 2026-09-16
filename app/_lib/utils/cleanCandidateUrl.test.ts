import * as fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import cleanCandidateUrl from './cleanCandidateUrl'

describe('cleanCandidateUrl', () => {
  describe('Whitespace and zero-width characters', () => {
    it('trims leading and trailing spaces, tabs, and newlines', () => {
      expect(cleanCandidateUrl('   https://example.com   ')).toBe(
        'https://example.com',
      )
      expect(cleanCandidateUrl('\t\nhttps://example.com/path\r\n')).toBe(
        'https://example.com/path',
      )
    })

    it('removes zero-width characters (ZWSP, ZWNJ, ZWJ, BOM)', () => {
      expect(
        cleanCandidateUrl('\u200Bhttps://example.com\u200C/test\u200D\uFEFF'),
      ).toBe('https://example.com/test')
      expect(cleanCandidateUrl('\uFEFFhttps://example.com')).toBe(
        'https://example.com',
      )
    })
  })

  describe('Enclosing brackets and quotation marks', () => {
    it('strips angle brackets', () => {
      expect(cleanCandidateUrl('<https://example.com>')).toBe(
        'https://example.com',
      )
      expect(cleanCandidateUrl('<<https://example.com>>')).toBe(
        'https://example.com',
      )
    })

    it('strips double quotes, single quotes, and backticks', () => {
      expect(cleanCandidateUrl('"https://example.com"')).toBe(
        'https://example.com',
      )
      expect(cleanCandidateUrl("'https://example.com'")).toBe(
        'https://example.com',
      )
      expect(cleanCandidateUrl('`https://example.com`')).toBe(
        'https://example.com',
      )
    })

    it('strips stacked or mixed enclosing characters', () => {
      expect(cleanCandidateUrl('\'"<https://example.com>"\'')).toBe(
        'https://example.com',
      )
      expect(cleanCandidateUrl('"`https://example.com`"')).toBe(
        'https://example.com',
      )
      expect(cleanCandidateUrl('<"https://example.com">')).toBe(
        'https://example.com',
      )
    })

    it('strips curly braces', () => {
      expect(cleanCandidateUrl('{https://example.com}')).toBe(
        'https://example.com',
      )
      expect(cleanCandidateUrl('{"https://example.com"}')).toBe(
        'https://example.com',
      )
    })

    it('strips typographic quotes and guillemets', () => {
      expect(cleanCandidateUrl('“https://example.com”')).toBe(
        'https://example.com',
      )
      expect(cleanCandidateUrl('‘https://example.com’')).toBe(
        'https://example.com',
      )
      expect(cleanCandidateUrl('«https://example.com»')).toBe(
        'https://example.com',
      )
      expect(cleanCandidateUrl('‹https://example.com›')).toBe(
        'https://example.com',
      )
      expect(cleanCandidateUrl('“https://example.com/foo.”')).toBe(
        'https://example.com/foo',
      )
    })

    it('strips CJK quotation marks and brackets', () => {
      expect(cleanCandidateUrl('「https://example.com」')).toBe(
        'https://example.com',
      )
      expect(cleanCandidateUrl('『https://example.com』')).toBe(
        'https://example.com',
      )
      expect(cleanCandidateUrl('【https://example.com】')).toBe(
        'https://example.com',
      )
      expect(cleanCandidateUrl('（https://example.com）')).toBe(
        'https://example.com',
      )
    })
  })

  describe('Sentence-ending punctuation', () => {
    it('strips trailing periods, commas, semicolons, colons, and exclamation marks', () => {
      expect(cleanCandidateUrl('https://example.com.')).toBe(
        'https://example.com',
      )
      expect(cleanCandidateUrl('https://example.com,')).toBe(
        'https://example.com',
      )
      expect(cleanCandidateUrl('https://example.com;')).toBe(
        'https://example.com',
      )
      expect(cleanCandidateUrl('https://example.com:')).toBe(
        'https://example.com',
      )
      expect(cleanCandidateUrl('https://example.com!')).toBe(
        'https://example.com',
      )
    })

    it('strips repeated and mixed trailing punctuation', () => {
      expect(cleanCandidateUrl('https://example.com...')).toBe(
        'https://example.com',
      )
      expect(cleanCandidateUrl('https://example.com!!')).toBe(
        'https://example.com',
      )
      expect(cleanCandidateUrl('https://example.com.,;:!')).toBe(
        'https://example.com',
      )
      expect(cleanCandidateUrl('https://example.com!;:,,..')).toBe(
        'https://example.com',
      )
    })

    it('strips CJK sentence-ending punctuation', () => {
      expect(cleanCandidateUrl('https://example.com。')).toBe(
        'https://example.com',
      )
      expect(cleanCandidateUrl('https://example.com，')).toBe(
        'https://example.com',
      )
      expect(cleanCandidateUrl('https://example.com、')).toBe(
        'https://example.com',
      )
      expect(cleanCandidateUrl('https://example.com！')).toBe(
        'https://example.com',
      )
      expect(cleanCandidateUrl('https://example.com？')).toBe(
        'https://example.com',
      )
    })
  })

  describe('Balanced vs. unbalanced parentheses and brackets', () => {
    it('strips enclosing parentheses', () => {
      expect(cleanCandidateUrl('(https://example.com)')).toBe(
        'https://example.com',
      )
      expect(cleanCandidateUrl('((https://example.com))')).toBe(
        'https://example.com',
      )
    })

    it('strips enclosing square brackets', () => {
      expect(cleanCandidateUrl('[https://example.com]')).toBe(
        'https://example.com',
      )
      expect(cleanCandidateUrl('[[https://example.com]]')).toBe(
        'https://example.com',
      )
    })

    it('preserves balanced parentheses in URL paths (e.g. Wikipedia links)', () => {
      expect(
        cleanCandidateUrl(
          'https://en.wikipedia.org/wiki/Rust_(programming_language)',
        ),
      ).toBe('https://en.wikipedia.org/wiki/Rust_(programming_language)')
    })

    it('preserves balanced brackets in URL query/paths', () => {
      expect(cleanCandidateUrl('https://example.com/api?filter=[active]')).toBe(
        'https://example.com/api?filter=[active]',
      )
    })

    it('strips outer enclosing parens while preserving balanced inner parens', () => {
      expect(
        cleanCandidateUrl(
          '(https://en.wikipedia.org/wiki/Rust_(programming_language))',
        ),
      ).toBe('https://en.wikipedia.org/wiki/Rust_(programming_language)')
    })

    it('strips outer enclosing brackets while preserving balanced inner brackets', () => {
      expect(cleanCandidateUrl('[https://example.com/item[1]]')).toBe(
        'https://example.com/item[1]',
      )
    })

    it('strips enclosing quotes inside parentheses and brackets', () => {
      expect(cleanCandidateUrl('("https://example.com")')).toBe(
        'https://example.com',
      )
      expect(cleanCandidateUrl("('https://example.com')")).toBe(
        'https://example.com',
      )
      expect(cleanCandidateUrl('["https://example.com"]')).toBe(
        'https://example.com',
      )
      expect(cleanCandidateUrl("['https://example.com']")).toBe(
        'https://example.com',
      )
      expect(cleanCandidateUrl('("https://example.com/foo.")')).toBe(
        'https://example.com/foo',
      )
    })

    it('strips unbalanced trailing parentheses, brackets, and braces', () => {
      expect(cleanCandidateUrl('https://example.com)')).toBe(
        'https://example.com',
      )
      expect(cleanCandidateUrl('https://example.com]')).toBe(
        'https://example.com',
      )
      expect(cleanCandidateUrl('https://example.com}')).toBe(
        'https://example.com',
      )
      expect(cleanCandidateUrl('https://example.com)))')).toBe(
        'https://example.com',
      )
    })

    it('cleans trailing punctuation after stripping unbalanced closing brackets', () => {
      expect(cleanCandidateUrl('(https://example.com).')).toBe(
        'https://example.com',
      )
      expect(cleanCandidateUrl('(https://example.com.)')).toBe(
        'https://example.com',
      )
      expect(cleanCandidateUrl('[https://example.com]!;:...')).toBe(
        'https://example.com',
      )
    })

    it('preserves query strings and ? in URLs', () => {
      expect(cleanCandidateUrl('https://example.com?query=1&sort=desc')).toBe(
        'https://example.com?query=1&sort=desc',
      )
    })
  })

  describe('Property-Based Testing (fast-check)', () => {
    it('always returns a string and never throws for arbitrary strings', () => {
      fc.assert(
        fc.property(fc.string(), (str) => {
          const cleaned = cleanCandidateUrl(str)
          expect(typeof cleaned).toBe('string')
        }),
        { numRuns: 300 },
      )
    })

    it('is idempotent on valid web URLs: cleanCandidateUrl(cleanCandidateUrl(url)) === cleanCandidateUrl(url)', () => {
      fc.assert(
        fc.property(
          fc.webUrl({ validSchemes: ['http', 'https', 'ftp'] }),
          (url) => {
            const cleanedOnce = cleanCandidateUrl(url)
            const cleanedTwice = cleanCandidateUrl(cleanedOnce)
            expect(cleanedTwice).toBe(cleanedOnce)
          },
        ),
        { numRuns: 300 },
      )
    })

    it('never contains zero-width characters in the output', () => {
      const zeroWidthChars = ['\u200B', '\u200C', '\u200D', '\uFEFF']
      fc.assert(
        fc.property(
          fc.string(),
          fc.subarray(zeroWidthChars, { minLength: 1 }),
          (str, zwList) => {
            const injected = str + zwList.join('') + str
            const cleaned = cleanCandidateUrl(injected)
            for (const zw of zeroWidthChars) {
              expect(cleaned.includes(zw)).toBe(false)
            }
          },
        ),
        { numRuns: 200 },
      )
    })

    it('strips arbitrary enclosing wrapper pairs from web URLs', () => {
      const wrappers = [
        ['<', '>'],
        ['"', '"'],
        ["'", "'"],
        ['`', '`'],
        ['(', ')'],
        ['[', ']'],
        ['{', '}'],
      ] as const

      fc.assert(
        fc.property(
          fc.webUrl({ validSchemes: ['http', 'https'] }),
          fc.constantFrom(...wrappers),
          (rawUrl, [left, right]) => {
            const cleanUrl = cleanCandidateUrl(rawUrl)
            const openParens = (cleanUrl.match(/\(/g) || []).length
            const closeParens = (cleanUrl.match(/\)/g) || []).length
            const openBrackets = (cleanUrl.match(/\[/g) || []).length
            const closeBrackets = (cleanUrl.match(/\]/g) || []).length
            const openBraces = (cleanUrl.match(/\{/g) || []).length
            const closeBraces = (cleanUrl.match(/\}/g) || []).length

            if (
              cleanUrl.length > 0 &&
              openParens === closeParens &&
              openBrackets === closeBrackets &&
              openBraces === closeBraces
            ) {
              const wrapped = `${left}${cleanUrl}${right}`
              expect(cleanCandidateUrl(wrapped)).toBe(cleanUrl)
            }
          },
        ),
        { numRuns: 300 },
      )
    })
  })
})
