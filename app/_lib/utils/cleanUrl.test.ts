import { describe, expect, it } from 'vitest'
import { cleanTrackingParams } from './cleanUrl'

describe('cleanTrackingParams', () => {
  it('returns empty string for invalid inputs', () => {
    // @ts-expect-error testing invalid inputs
    expect(cleanTrackingParams(null)).toBe('')
    // @ts-expect-error testing invalid inputs
    expect(cleanTrackingParams(undefined)).toBe('')
    expect(cleanTrackingParams('')).toBe('')
  })

  it('leaves URLs without tracking parameters untouched', () => {
    expect(cleanTrackingParams('https://example.com')).toBe(
      'https://example.com/',
    )
    expect(cleanTrackingParams('https://example.com/path')).toBe(
      'https://example.com/path',
    )
    expect(cleanTrackingParams('https://example.com/path?article=123')).toBe(
      'https://example.com/path?article=123',
    )
  })

  it('removes standard UTM parameters', () => {
    const url =
      'https://example.com/article?utm_source=twitter&utm_medium=social&utm_campaign=summer_sale&utm_term=keyword&utm_content=logolink'
    expect(cleanTrackingParams(url)).toBe('https://example.com/article')
  })

  it('removes wildcard UTM parameters (case-insensitive prefixes)', () => {
    const url = 'https://example.com/?utm_custom=test&UTM_ID=99'
    expect(cleanTrackingParams(url)).toBe('https://example.com/')
  })

  it('removes click ID tracking parameters (fbclid, gclid, dclid, msclkid, mc_eid, igshid)', () => {
    const url =
      'https://example.com/?fbclid=123&gclid=456&dclid=789&msclkid=abc&mc_eid=def&igshid=ghi'
    expect(cleanTrackingParams(url)).toBe('https://example.com/')
  })

  it('removes YouTube share tracking parameter (si)', () => {
    const url = 'https://youtu.be/dQw4w9WgXcQ?si=abcdef123456'
    expect(cleanTrackingParams(url)).toBe('https://youtu.be/dQw4w9WgXcQ')
  })

  it('removes referral parameters (ref, ref_src, ref_url, wildcard ref_*)', () => {
    const url =
      'https://example.com/?ref=producthunt&ref_src=twsrc&ref_url=custom&ref_affiliate=xyz'
    expect(cleanTrackingParams(url)).toBe('https://example.com/')
  })

  it('removes Amazon-style /ref= path segments', () => {
    const url =
      'https://www.amazon.com/dp/B08N5WRWNW/ref=sr_1_1?keywords=laptop'
    expect(cleanTrackingParams(url)).toBe(
      'https://www.amazon.com/dp/B08N5WRWNW?keywords=laptop',
    )
  })

  it('preserves non-tracking query parameters when tracking parameters are removed', () => {
    const url =
      'https://example.com/search?q=react&category=tech&utm_source=newsletter&page=2'
    expect(cleanTrackingParams(url)).toBe(
      'https://example.com/search?q=react&category=tech&page=2',
    )
  })

  it('preserves hash fragments after cleaning', () => {
    const url = 'https://example.com/docs?utm_medium=email#installation-guide'
    expect(cleanTrackingParams(url)).toBe(
      'https://example.com/docs#installation-guide',
    )
  })

  it('removes click IDs case-insensitively and handles modern ad click IDs (twclid, ttclid, wbraid, gbraid, yclid)', () => {
    const url =
      'https://example.com/?FBCLID=123&GCLID=456&SI=abc&twclid=tw1&ttclid=tt2&wbraid=wb3&gbraid=gb4&yclid=yc5'
    expect(cleanTrackingParams(url)).toBe('https://example.com/')
  })

  it('cleans tracking parameters on schemeless web URLs', () => {
    const url = 'example.com/article?utm_source=twitter&keep=val#section'
    expect(cleanTrackingParams(url)).toBe(
      'example.com/article?keep=val#section',
    )
  })

  it('handles malformed URLs with /ref= fallback gracefully', () => {
    expect(cleanTrackingParams('not-a-url/ref=something')).toBe('not-a-url')
    expect(
      cleanTrackingParams('not-a-url?dest=/ref=something&utm_source=1&keep=2'),
    ).toBe('not-a-url?dest=%2Fref%3Dsomething&keep=2')
  })
})
