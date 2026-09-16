import { describe, expect, it } from 'vitest'
import { extractSharedLink, parseShareParams } from './share'

describe('share utils', () => {
  describe('extractSharedLink', () => {
    it('extracts a clean URL from the url parameter', () => {
      const result = extractSharedLink({
        url: 'https://example.com/article',
        title: 'Interesting Article',
      })
      expect(result.link).toBe('https://example.com/article')
      expect(result.description).toBe('Interesting Article')
    })

    it('extracts URL embedded inside text parameter', () => {
      const result = extractSharedLink({
        text: 'Check this recipe out: https://example.com/recipe - it is great',
      })
      expect(result.link).toBe('https://example.com/recipe')
      expect(result.description).toContain('Check this recipe out')
      expect(result.description).toContain('it is great')
    })

    it('handles bracketed and punctuated URLs', () => {
      const result = extractSharedLink({
        url: '<https://example.com/item>,',
      })
      expect(result.link).toBe('https://example.com/item')
    })

    it('handles curly braces, quotes, and complex balanced parentheses in URLs', () => {
      const result = extractSharedLink({
        url: '“{https://en.wikipedia.org/wiki/React_(software)}”',
      })
      expect(result.link).toBe('https://en.wikipedia.org/wiki/React_(software)')
    })
  })

  describe('parseShareParams', () => {
    it('returns null when no share parameters are present', () => {
      expect(parseShareParams('')).toBeNull()
      expect(parseShareParams('?unrelated=123&other=abc')).toBeNull()
      expect(parseShareParams(new URLSearchParams('foo=bar'))).toBeNull()
    })

    it('parses standard share parameters from query string', () => {
      const result = parseShareParams(
        '?url=https%3A%2F%2Fexample.com&title=Example+Site',
      )
      expect(result).not.toBeNull()
      expect(result?.extractedLink).toBe('https://example.com')
      expect(result?.extractedDesc).toBe('Example Site')
    })

    it('parses link parameter as fallback for url parameter', () => {
      const result = parseShareParams('?link=https%3A%2F%2Fexample.com%2Ftest')
      expect(result).not.toBeNull()
      expect(result?.extractedLink).toBe('https://example.com/test')
    })

    it('parses share parameters when given a full URL or path string', () => {
      const fullUrl =
        'https://lsavr.com/share?url=https%3A%2F%2Fexample.com%2Fpage&title=Page'
      const result = parseShareParams(fullUrl)
      expect(result).not.toBeNull()
      expect(result?.extractedLink).toBe('https://example.com/page')
      expect(result?.extractedDesc).toBe('Page')
    })

    it('reassembles unencoded orphaned query parameters in shared URLs', () => {
      // Simulates an unencoded shortcut input where the shared URL had query params
      // e.g., ?url=https://example.com/search?q=hello&category=books
      const queryString =
        '?url=https://example.com/search?q=hello&category=books'
      const result = parseShareParams(queryString)
      expect(result).not.toBeNull()
      expect(result?.extractedLink).toContain(
        'https://example.com/search?q=hello',
      )
      expect(result?.extractedLink).toContain('category=books')
    })

    it('inserts orphaned parameters before hash fragments', () => {
      const queryString =
        '?url=https://example.com/article#intro&source=shortcut'
      const result = parseShareParams(queryString)
      expect(result).not.toBeNull()
      expect(result?.extractedLink).toBe(
        'https://example.com/article?source=shortcut#intro',
      )
    })

    it('preserves empty query parameter keys and values', () => {
      const queryString = '?url=https://example.com/search?q=test&filter='
      const result = parseShareParams(queryString)
      expect(result).not.toBeNull()
      expect(result?.extractedLink).toBe(
        'https://example.com/search?q=test&filter=',
      )
    })

    it('handles URLSearchParams object input', () => {
      const params = new URLSearchParams()
      params.set('text', 'https://github.com awesome repo')
      const result = parseShareParams(params)
      expect(result).not.toBeNull()
      expect(result?.extractedLink).toBe('https://github.com')
      expect(result?.extractedDesc).toBe('awesome repo')
    })

    it('parses text-only notes when no URL is present', () => {
      const result = parseShareParams('?text=Quick+note+to+save')
      expect(result).not.toBeNull()
      expect(result?.extractedLink).toBe('')
      expect(result?.extractedDesc).toBe('Quick note to save')
    })

    it('parses title-only share when no URL is present', () => {
      const result = parseShareParams('?title=Important+Bookmark')
      expect(result).not.toBeNull()
      expect(result?.extractedLink).toBe('')
      expect(result?.extractedDesc).toBe('Important Bookmark')
    })

    it('parses combined title and text notes when no URL is present', () => {
      const result = parseShareParams('?title=Header&text=Body+content')
      expect(result).not.toBeNull()
      expect(result?.extractedLink).toBe('')
      expect(result?.extractedDesc).toBe('Header — Body content')
    })

    it('gives url parameter priority over link parameter when both are present', () => {
      const result = parseShareParams(
        '?url=https%3A%2F%2Fprimary.example.com&link=https%3A%2F%2Ffallback.example.com',
      )
      expect(result).not.toBeNull()
      expect(result?.extractedLink).toBe('https://primary.example.com')
    })

    it('extracts schemeless domain from text parameter when url parameter is absent', () => {
      const result = parseShareParams('?text=github.com%2Ffacebook%2Freact')
      expect(result).not.toBeNull()
      expect(result?.extractedLink).toBe('https://github.com/facebook/react')
      expect(result?.extractedDesc).toBe('')
    })

    it('extracts embedded URL and preserves surrounding text from text parameter', () => {
      const result = parseShareParams(
        '?text=Check+out+https%3A%2F%2Fgithub.com%2Ffacebook%2Freact+for+more+details',
      )
      expect(result).not.toBeNull()
      expect(result?.extractedLink).toBe('https://github.com/facebook/react')
      expect(result?.extractedDesc).toBe('Check out for more details')
    })

    it('reassembles multiple unencoded orphaned parameters in complex query URLs', () => {
      const queryString = '?url=https://example.com/api?a=1&b=2&c=3&view=table'
      const result = parseShareParams(queryString)
      expect(result).not.toBeNull()
      expect(result?.extractedLink).toBe(
        'https://example.com/api?a=1&b=2&c=3&view=table',
      )
    })
  })
})
