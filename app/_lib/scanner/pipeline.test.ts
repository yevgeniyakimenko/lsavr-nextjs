import * as fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import isUrl from '@/_lib/utils/isUrl'
import {
  cleanCandidateUrl,
  isCommonNonDomainFile,
  isSchemelessDomain,
  normalizeScannedLink,
} from './pipeline'

describe('pipeline link scanning helpers', () => {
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
        expect(
          cleanCandidateUrl('https://example.com/api?filter=[active]'),
        ).toBe('https://example.com/api?filter=[active]')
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

      it('strips unbalanced trailing parentheses and brackets', () => {
        expect(cleanCandidateUrl('https://example.com)')).toBe(
          'https://example.com',
        )
        expect(cleanCandidateUrl('https://example.com]')).toBe(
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

              if (
                cleanUrl.length > 0 &&
                openParens === closeParens &&
                openBrackets === closeBrackets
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

  describe('isSchemelessDomain', () => {
    describe('Valid domains without scheme', () => {
      it('accepts standard apex domains and subdomains', () => {
        expect(isSchemelessDomain('example.com')).toBe(true)
        expect(isSchemelessDomain('www.example.com')).toBe(true)
        expect(isSchemelessDomain('sub.domain.example.org')).toBe(true)
        expect(isSchemelessDomain('service.co.uk')).toBe(true)
        expect(isSchemelessDomain('a.io')).toBe(true)
      })

      it('accepts domains with hyphens and numbers', () => {
        expect(isSchemelessDomain('my-site.com')).toBe(true)
        expect(isSchemelessDomain('test-123.example-app.org')).toBe(true)
        expect(isSchemelessDomain('123site.com')).toBe(true)
      })

      it('accepts domains with valid port numbers', () => {
        expect(isSchemelessDomain('example.com:80')).toBe(true)
        expect(isSchemelessDomain('example.com:8080')).toBe(true)
        expect(isSchemelessDomain('sub.example.com:3000')).toBe(true)
      })

      it('accepts domains with paths, query parameters, and fragments', () => {
        expect(isSchemelessDomain('example.com/')).toBe(true)
        expect(isSchemelessDomain('example.com/path/to/page')).toBe(true)
        expect(isSchemelessDomain('example.com?query=true&sort=asc')).toBe(true)
        expect(isSchemelessDomain('example.com/path#section')).toBe(true)
        expect(isSchemelessDomain('example.com:8080/api/v1?key=val#tag')).toBe(
          true,
        )
      })

      it('accepts localhost with or without port and paths', () => {
        expect(isSchemelessDomain('localhost')).toBe(true)
        expect(isSchemelessDomain('LOCALHOST')).toBe(true)
        expect(isSchemelessDomain('localhost:3000')).toBe(true)
        expect(isSchemelessDomain('localhost:8080/dashboard')).toBe(true)
        expect(isSchemelessDomain('localhost?debug=1')).toBe(true)
      })

      it('accepts valid IPv4 addresses', () => {
        expect(isSchemelessDomain('127.0.0.1')).toBe(true)
        expect(isSchemelessDomain('192.168.1.1:8080')).toBe(true)
        expect(isSchemelessDomain('10.0.0.1/status')).toBe(true)
        expect(isSchemelessDomain('0.0.0.0')).toBe(true)
        expect(isSchemelessDomain('255.255.255.255')).toBe(true)
      })
    })

    describe('Invalid inputs and edge cases', () => {
      it('rejects falsy, empty, and non-string-like values', () => {
        expect(isSchemelessDomain('')).toBe(false)
        // @ts-expect-error - testing invalid runtime types
        expect(isSchemelessDomain(null)).toBe(false)
        // @ts-expect-error - testing invalid runtime types
        expect(isSchemelessDomain(undefined)).toBe(false)
      })

      it('rejects strings with spaces or @ symbols', () => {
        expect(isSchemelessDomain('example .com')).toBe(false)
        expect(isSchemelessDomain('example.com/path with spaces')).toBe(false)
        expect(isSchemelessDomain('user@example.com')).toBe(false)
        expect(isSchemelessDomain('admin:secret@example.com')).toBe(false)
      })

      it('rejects strings that already include a URL scheme', () => {
        expect(isSchemelessDomain('http://example.com')).toBe(false)
        expect(isSchemelessDomain('https://example.com')).toBe(false)
        expect(isSchemelessDomain('ftp://example.com')).toBe(false)
        expect(isSchemelessDomain('custom-scheme://example.com')).toBe(false)
      })

      it('rejects non-HTTP URI schemes', () => {
        expect(isSchemelessDomain('mailto:test@example.com')).toBe(false)
        expect(isSchemelessDomain('tel:+1234567890')).toBe(false)
        expect(isSchemelessDomain('javascript:alert(1)')).toBe(false)
        expect(isSchemelessDomain('sms:123456')).toBe(false)
        expect(isSchemelessDomain('data:text/plain;base64,abc')).toBe(false)
      })

      it('rejects invalid ports', () => {
        expect(isSchemelessDomain('example.com:abc')).toBe(false)
        expect(isSchemelessDomain('example.com:80a')).toBe(false)
        expect(isSchemelessDomain('localhost:xyz')).toBe(false)
      })

      it('rejects invalid domain structures', () => {
        expect(isSchemelessDomain('example')).toBe(false)
        expect(isSchemelessDomain('.example.com')).toBe(false)
        expect(isSchemelessDomain('example.com.')).toBe(false)
        expect(isSchemelessDomain('-example.com')).toBe(false)
        expect(isSchemelessDomain('example-.com')).toBe(false)
        expect(isSchemelessDomain('example.c')).toBe(false)
        expect(isSchemelessDomain('example.123')).toBe(false)
      })

      it('rejects out-of-range IPv4 addresses', () => {
        expect(isSchemelessDomain('256.0.0.1')).toBe(false)
        expect(isSchemelessDomain('192.168.1.999')).toBe(false)
        expect(isSchemelessDomain('1.2.3.4.5')).toBe(false)
      })
    })

    describe('Property-Based Testing (fast-check)', () => {
      it('always returns a boolean and never throws for arbitrary strings', () => {
        fc.assert(
          fc.property(fc.string(), (str) => {
            const res = isSchemelessDomain(str)
            expect(typeof res).toBe('boolean')
          }),
          { numRuns: 300 },
        )
      })

      it('rejects any string containing spaces or @', () => {
        fc.assert(
          fc.property(
            fc.string(),
            fc.constantFrom(' ', '@'),
            (str, separator) => {
              const withIllegalChar = `${str}${separator}`
              expect(isSchemelessDomain(withIllegalChar)).toBe(false)
            },
          ),
          { numRuns: 200 },
        )
      })

      it('rejects any string with http:// or https:// schemes', () => {
        fc.assert(
          fc.property(fc.webUrl({ validSchemes: ['http', 'https'] }), (url) => {
            expect(isSchemelessDomain(url)).toBe(false)
          }),
          { numRuns: 200 },
        )
      })

      it('accepts valid domains generated by fast-check', () => {
        fc.assert(
          fc.property(fc.domain(), (domain) => {
            // fast-check domain generates valid hostnames like 'a.com'
            expect(isSchemelessDomain(domain)).toBe(true)
          }),
          { numRuns: 200 },
        )
      })

      it('accepts arbitrary valid IPv4 addresses', () => {
        fc.assert(
          fc.property(
            fc.tuple(fc.nat(255), fc.nat(255), fc.nat(255), fc.nat(255)),
            ([a, b, c, d]) => {
              const ip = `${a}.${b}.${c}.${d}`
              expect(isSchemelessDomain(ip)).toBe(true)
            },
          ),
          { numRuns: 200 },
        )
      })

      it('rejects IPv4 addresses with an octet >= 256', () => {
        fc.assert(
          fc.property(
            fc.integer({ min: 256, max: 999 }),
            fc.nat(255),
            fc.nat(255),
            fc.nat(255),
            (invalidOctet, b, c, d) => {
              const ip = `${invalidOctet}.${b}.${c}.${d}`
              expect(isSchemelessDomain(ip)).toBe(false)
            },
          ),
          { numRuns: 200 },
        )
      })
    })
  })

  describe('normalizeScannedLink', () => {
    describe('Direct URLs with protocol', () => {
      it('returns valid HTTP and HTTPS URLs directly', () => {
        expect(normalizeScannedLink('https://example.com')).toBe(
          'https://example.com',
        )
        expect(normalizeScannedLink('http://example.com/path?query=1')).toBe(
          'http://example.com/path?query=1',
        )
        expect(normalizeScannedLink('ftp://example.com/file.zip')).toBe(
          'ftp://example.com/file.zip',
        )
      })

      it('normalizes URLs wrapped in brackets, quotes, or whitespace', () => {
        expect(normalizeScannedLink('<https://example.com>')).toBe(
          'https://example.com',
        )
        expect(normalizeScannedLink('"https://example.com"')).toBe(
          'https://example.com',
        )
        expect(normalizeScannedLink('(https://example.com)')).toBe(
          'https://example.com',
        )
        expect(normalizeScannedLink('  https://example.com\n')).toBe(
          'https://example.com',
        )
      })

      it('normalizes URLs ending with sentence punctuation', () => {
        expect(normalizeScannedLink('https://example.com.')).toBe(
          'https://example.com',
        )
        expect(normalizeScannedLink('https://example.com!')).toBe(
          'https://example.com',
        )
      })

      it('preserves balanced parentheses in URL paths', () => {
        expect(
          normalizeScannedLink(
            'https://en.wikipedia.org/wiki/Rust_(programming_language)',
          ),
        ).toBe('https://en.wikipedia.org/wiki/Rust_(programming_language)')
        expect(
          normalizeScannedLink(
            '(https://en.wikipedia.org/wiki/Rust_(programming_language)).',
          ),
        ).toBe('https://en.wikipedia.org/wiki/Rust_(programming_language)')
      })
    })

    describe('Schemeless domains', () => {
      it('prepends https:// to naked domains and subdomains', () => {
        expect(normalizeScannedLink('example.com')).toBe('https://example.com')
        expect(normalizeScannedLink('www.example.com')).toBe(
          'https://www.example.com',
        )
        expect(normalizeScannedLink('sub.domain.org/path?key=val')).toBe(
          'https://sub.domain.org/path?key=val',
        )
        expect(normalizeScannedLink('github.com/facebook/react')).toBe(
          'https://github.com/facebook/react',
        )
      })

      it('prepends https:// to domains with ports', () => {
        expect(normalizeScannedLink('example.com:8080/test')).toBe(
          'https://example.com:8080/test',
        )
        expect(normalizeScannedLink('localhost:3000')).toBe(
          'https://localhost:3000',
        )
      })

      it('normalizes schemeless domains wrapped in punctuation/brackets', () => {
        expect(normalizeScannedLink('(example.com/page).')).toBe(
          'https://example.com/page',
        )
        expect(normalizeScannedLink('"github.com"')).toBe('https://github.com')
        expect(normalizeScannedLink('<example.org/about>')).toBe(
          'https://example.org/about',
        )
      })
    })

    describe('Embedded URLs in surrounding text (OCR / QR notes)', () => {
      it('extracts embedded HTTP/HTTPS URL from surrounding sentence text', () => {
        expect(
          normalizeScannedLink(
            'Visit our website at https://example.com today!',
          ),
        ).toBe('https://example.com')
        expect(
          normalizeScannedLink(
            'Scan result: (https://example.com/menu). Enjoy!',
          ),
        ).toBe('https://example.com/menu')
        expect(
          normalizeScannedLink(
            'Important notice:\nhttps://status.example.com/incident/123\nPlease check.',
          ),
        ).toBe('https://status.example.com/incident/123')
      })

      it('extracts embedded www URL and prepends https://', () => {
        expect(
          normalizeScannedLink('Find more details at www.example.com/info.'),
        ).toBe('https://www.example.com/info')
        expect(
          normalizeScannedLink('Check out (www.example.com) for updates'),
        ).toBe('https://www.example.com')
      })

      it('ignores common non-domain filenames without path in multi-word text', () => {
        expect(
          normalizeScannedLink('Run node main.js to start server'),
        ).toBeNull()
        expect(
          normalizeScannedLink('Please review package.json before committing'),
        ).toBeNull()
        expect(
          normalizeScannedLink('Edit style.css or README.md in the repo'),
        ).toBeNull()
        expect(
          normalizeScannedLink('Please find attached invoice.pdf for details'),
        ).toBeNull()
        expect(
          normalizeScannedLink('Review quarterly report.docx in the folder'),
        ).toBeNull()
        expect(
          normalizeScannedLink('Execute script.py or setup.sh now'),
        ).toBeNull()
      })

      it('ignores common non-domain filenames without path as isolated tokens', () => {
        expect(normalizeScannedLink('main.js')).toBeNull()
        expect(normalizeScannedLink('package.json')).toBeNull()
        expect(normalizeScannedLink('README.md')).toBeNull()
        expect(normalizeScannedLink('style.css')).toBeNull()
        expect(normalizeScannedLink('index.html')).toBeNull()
        expect(normalizeScannedLink('invoice.pdf')).toBeNull()
        expect(normalizeScannedLink('report.docx')).toBeNull()
        expect(normalizeScannedLink('data.xlsx')).toBeNull()
        expect(normalizeScannedLink('script.py')).toBeNull()
        expect(normalizeScannedLink('setup.sh')).toBeNull()
        expect(normalizeScannedLink('main.go')).toBeNull()
        expect(normalizeScannedLink('main.rs')).toBeNull()
        expect(normalizeScannedLink('Cargo.lock')).toBeNull()
        expect(normalizeScannedLink('Cargo.toml')).toBeNull()
        expect(normalizeScannedLink('config.ini')).toBeNull()
        expect(normalizeScannedLink('App.vue')).toBeNull()
        expect(normalizeScannedLink('module.wasm')).toBeNull()
        expect(normalizeScannedLink('main.js/foo')).toBeNull()
        expect(normalizeScannedLink('script.py/run')).toBeNull()
      })

      it('correctly extracts schemeless domain when preceded by non-domain filenames', () => {
        expect(
          normalizeScannedLink(
            'Check main.js or visit docs.example.com/start for setup',
          ),
        ).toBe('https://docs.example.com/start')
        expect(
          normalizeScannedLink(
            'Inspect package.json and visit github.com/facebook/react',
          ),
        ).toBe('https://github.com/facebook/react')
      })

      it('preserves URLs containing filenames when a path is present', () => {
        expect(
          normalizeScannedLink('Download assets from example.com/style.css'),
        ).toBe('https://example.com/style.css')
        expect(
          normalizeScannedLink(
            'Check the schema at https://example.com/config.json',
          ),
        ).toBe('https://example.com/config.json')
      })

      it('recognizes developer .sh domains and multi-level ccSLD domains', () => {
        expect(normalizeScannedLink('brew.sh')).toBe('https://brew.sh')
        expect(normalizeScannedLink('Install from bun.sh today')).toBe(
          'https://bun.sh',
        )
        expect(normalizeScannedLink('senado.gov.py')).toBe(
          'https://senado.gov.py',
        )
        expect(
          normalizeScannedLink('Visit senado.gov.py for legislation'),
        ).toBe('https://senado.gov.py')
        expect(normalizeScannedLink('campus.ac.py')).toBe(
          'https://campus.ac.py',
        )
        expect(normalizeScannedLink('ox.ac.uk')).toBe('https://ox.ac.uk')
      })

      it('normalizes links enclosed in typographic quotes or guillemets', () => {
        expect(normalizeScannedLink('“https://example.com”')).toBe(
          'https://example.com',
        )
        expect(normalizeScannedLink('‘https://example.com’')).toBe(
          'https://example.com',
        )
        expect(normalizeScannedLink('«https://example.com»')).toBe(
          'https://example.com',
        )
        expect(normalizeScannedLink('“example.com”')).toBe(
          'https://example.com',
        )
      })

      it('strips trailing sentence question marks while preserving URL query parameters', () => {
        expect(normalizeScannedLink('Have you seen (example.com)?')).toBe(
          'https://example.com',
        )
        expect(normalizeScannedLink('Did you check https://example.com?')).toBe(
          'https://example.com',
        )
        expect(
          normalizeScannedLink('Have you visited https://example.com/faq?'),
        ).toBe('https://example.com/faq')
        expect(normalizeScannedLink('Visit https://example.com?foo=bar')).toBe(
          'https://example.com?foo=bar',
        )
        expect(
          normalizeScannedLink('Visit https://example.com/search?q=test?'),
        ).toBe('https://example.com/search?q=test')
      })

      it('normalizes links enclosed in Spanish inverted punctuation', () => {
        expect(normalizeScannedLink('¿example.com?')).toBe(
          'https://example.com',
        )
        expect(normalizeScannedLink('¡example.com!')).toBe(
          'https://example.com',
        )
        expect(normalizeScannedLink('¿https://example.com/start?')).toBe(
          'https://example.com/start',
        )
        expect(normalizeScannedLink('¡https://example.com/promo!')).toBe(
          'https://example.com/promo',
        )
      })

      it('normalizes links enclosed in East Asian and fullwidth punctuation and brackets', () => {
        expect(normalizeScannedLink('https://example.com。')).toBe(
          'https://example.com',
        )
        expect(normalizeScannedLink('「https://example.com」')).toBe(
          'https://example.com',
        )
        expect(normalizeScannedLink('【https://example.com】')).toBe(
          'https://example.com',
        )
        expect(normalizeScannedLink('（https://example.com）')).toBe(
          'https://example.com',
        )
        expect(normalizeScannedLink('「example.com」')).toBe(
          'https://example.com',
        )
        expect(
          normalizeScannedLink(
            '詳しくは「https://example.com/help」をご覧ください。',
          ),
        ).toBe('https://example.com/help')
      })

      it('ignores sentence boundaries missing spaces in multi-word OCR text', () => {
        expect(
          normalizeScannedLink('Here is our review.Next we will discuss'),
        ).toBeNull()
        expect(
          normalizeScannedLink('Hello John.Doe welcome to the team'),
        ).toBeNull()
        expect(
          normalizeScannedLink('The deployment is done.Please verify in prod'),
        ).toBeNull()
      })

      it('normalizes .cc domains and allows arduino.cc', () => {
        expect(normalizeScannedLink('arduino.cc')).toBe('https://arduino.cc')
        expect(
          normalizeScannedLink('Visit arduino.cc for hardware documentation'),
        ).toBe('https://arduino.cc')
      })
    })

    describe('isCommonNonDomainFile', () => {
      it('identifies common file extensions without paths as non-domains', () => {
        expect(isCommonNonDomainFile('main.js')).toBe(true)
        expect(isCommonNonDomainFile('package.json')).toBe(true)
        expect(isCommonNonDomainFile('README.md')).toBe(true)
        expect(isCommonNonDomainFile('style.css')).toBe(true)
        expect(isCommonNonDomainFile('index.html')).toBe(true)
        expect(isCommonNonDomainFile('invoice.pdf')).toBe(true)
        expect(isCommonNonDomainFile('report.docx')).toBe(true)
        expect(isCommonNonDomainFile('data.xlsx')).toBe(true)
        expect(isCommonNonDomainFile('script.py')).toBe(true)
        expect(isCommonNonDomainFile('install.sh')).toBe(true)
        expect(isCommonNonDomainFile('query.sql')).toBe(true)
        expect(isCommonNonDomainFile('installer.exe')).toBe(true)
      })

      it('returns false for developer .sh domains in allowlist', () => {
        expect(isCommonNonDomainFile('brew.sh')).toBe(false)
        expect(isCommonNonDomainFile('bun.sh')).toBe(false)
        expect(isCommonNonDomainFile('ohmyz.sh')).toBe(false)
      })

      it('returns false for multi-level country-code domains', () => {
        expect(isCommonNonDomainFile('senado.gov.py')).toBe(false)
        expect(isCommonNonDomainFile('news.com.py')).toBe(false)
        expect(isCommonNonDomainFile('campus.ac.py')).toBe(false)
      })

      it('handles tokens with paths correctly: files with subpaths return true, web domains with paths return false', () => {
        expect(isCommonNonDomainFile('example.com/main.js')).toBe(false)
        expect(isCommonNonDomainFile('site.org/assets/style.css')).toBe(false)
        expect(isCommonNonDomainFile('main.js/subpath')).toBe(true)
        expect(isCommonNonDomainFile('script.py/run')).toBe(true)
      })

      it('identifies new developer extensions as non-domains', () => {
        expect(isCommonNonDomainFile('main.go')).toBe(true)
        expect(isCommonNonDomainFile('main.rs')).toBe(true)
        expect(isCommonNonDomainFile('Cargo.lock')).toBe(true)
        expect(isCommonNonDomainFile('Cargo.toml')).toBe(true)
        expect(isCommonNonDomainFile('config.ini')).toBe(true)
        expect(isCommonNonDomainFile('App.vue')).toBe(true)
        expect(isCommonNonDomainFile('module.wasm')).toBe(true)
      })

      it('returns false for standard web domains', () => {
        expect(isCommonNonDomainFile('example.com')).toBe(false)
        expect(isCommonNonDomainFile('docs.google.com')).toBe(false)
        expect(isCommonNonDomainFile('github.io')).toBe(false)
      })
    })

    describe('Invalid inputs and edge cases', () => {
      it('returns null for falsy, empty, or whitespace-only inputs', () => {
        expect(normalizeScannedLink(null)).toBeNull()
        expect(normalizeScannedLink(undefined)).toBeNull()
        expect(normalizeScannedLink('')).toBeNull()
        expect(normalizeScannedLink('   ')).toBeNull()
        expect(normalizeScannedLink('\t\r\n')).toBeNull()
      })

      it('returns null for non-string runtime types', () => {
        // @ts-expect-error - testing invalid runtime types
        expect(normalizeScannedLink(123)).toBeNull()
        // @ts-expect-error - testing invalid runtime types
        expect(normalizeScannedLink(true)).toBeNull()
        // @ts-expect-error - testing invalid runtime types
        expect(normalizeScannedLink({})).toBeNull()
        // @ts-expect-error - testing invalid runtime types
        expect(normalizeScannedLink([])).toBeNull()
      })

      it('returns null for plain text without URLs or domains', () => {
        expect(
          normalizeScannedLink('Hello world this is not a link'),
        ).toBeNull()
        expect(normalizeScannedLink('1234567890')).toBeNull()
        expect(
          normalizeScannedLink('just some notes on a business card'),
        ).toBeNull()
      })

      it('returns null for incomplete schemes or malformed URLs', () => {
        expect(normalizeScannedLink('http://')).toBeNull()
        expect(normalizeScannedLink('https://')).toBeNull()
        expect(normalizeScannedLink('ftp://')).toBeNull()
        expect(normalizeScannedLink('https://   ')).toBeNull()
      })

      it('returns null for non-web schemes without embedded web URLs', () => {
        expect(normalizeScannedLink('mailto:user@example.com')).toBeNull()
        expect(normalizeScannedLink('tel:+1234567890')).toBeNull()
        expect(normalizeScannedLink('sms:1234567890')).toBeNull()
        expect(normalizeScannedLink('javascript:alert(1)')).toBeNull()
      })
    })

    describe('Property-Based Testing (fast-check)', () => {
      it('never throws for arbitrary input types', () => {
        fc.assert(
          fc.property(fc.anything(), (val) => {
            const result = normalizeScannedLink(val as unknown as string)
            expect(result === null || typeof result === 'string').toBe(true)
          }),
          { numRuns: 300 },
        )
      })

      it('always produces a valid URL when a non-null result is returned', () => {
        fc.assert(
          fc.property(fc.string(), (str) => {
            const normalized = normalizeScannedLink(str)
            if (normalized !== null) {
              expect(isUrl(normalized)).toBe(true)
            }
          }),
          { numRuns: 300 },
        )
      })

      it('always returns a URL with http://, https://, or ftp:// scheme when non-null', () => {
        fc.assert(
          fc.property(fc.string(), (str) => {
            const normalized = normalizeScannedLink(str)
            if (normalized !== null) {
              const hasValidScheme =
                normalized.startsWith('http://') ||
                normalized.startsWith('https://') ||
                normalized.startsWith('ftp://')
              expect(hasValidScheme).toBe(true)
            }
          }),
          { numRuns: 300 },
        )
      })

      it('successfully normalizes arbitrary valid web URLs', () => {
        fc.assert(
          fc.property(fc.webUrl({ validSchemes: ['http', 'https'] }), (url) => {
            const normalized = normalizeScannedLink(url)
            expect(normalized).not.toBeNull()
            expect(isUrl(normalized)).toBe(true)
          }),
          { numRuns: 200 },
        )
      })

      it('normalizes arbitrary valid web URLs wrapped in brackets or quotes', () => {
        const wrappers = [
          ['<', '>'],
          ['"', '"'],
          ["'", "'"],
          ['(', ')'],
          ['[', ']'],
        ] as const

        fc.assert(
          fc.property(
            fc.webUrl({ validSchemes: ['http', 'https'] }),
            fc.constantFrom(...wrappers),
            (url, [left, right]) => {
              if (!url.endsWith(')') && !url.endsWith(']')) {
                const wrapped = `${left}${url}${right}`
                const normalized = normalizeScannedLink(wrapped)
                expect(normalized).not.toBeNull()
                expect(isUrl(normalized)).toBe(true)
              }
            },
          ),
          { numRuns: 200 },
        )
      })

      it('normalizes schemeless domains by prepending https://', () => {
        fc.assert(
          fc.property(
            fc.domain().filter((domain) => !isCommonNonDomainFile(domain)),
            (domain) => {
              const normalized = normalizeScannedLink(domain)
              expect(normalized).toBe(`https://${domain}`)
              expect(isUrl(normalized)).toBe(true)
            },
          ),
          { numRuns: 200 },
        )
      })

      it('recovers embedded URLs surrounded by prefix and suffix text', () => {
        fc.assert(
          fc.property(
            fc.webUrl({ validSchemes: ['https'] }),
            fc.stringMatching(/^[A-Za-z0-9 ]{1,20}$/),
            fc.stringMatching(/^[A-Za-z0-9 ]{1,20}$/),
            (url, prefix, suffix) => {
              if (!url.endsWith(')') && !url.endsWith(']')) {
                const embedded = `${prefix} ${url} ${suffix}`
                const normalized = normalizeScannedLink(embedded)
                expect(normalized).not.toBeNull()
                expect(isUrl(normalized)).toBe(true)
              }
            },
          ),
          { numRuns: 200 },
        )
      })
    })
  })
})
