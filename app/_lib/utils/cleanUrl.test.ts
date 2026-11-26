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
      'https://www.amazon.com/dp/B08N5WRWNW',
    )
  })

  it('removes the entire query string from Amazon URLs on any regional domain', () => {
    const url =
      'https://www.amazon.ca/Logitech-resolution-auto-light-balance-privacy/dp/B0BXGFFSL1?pd_rd_w=6pZMp&content-id=amzn1.sym.71b143cf-65bd-4424-a78c-1883376ef591&pf_rd_p=71b143cf-65bd-4424-a78c-1883376ef591&pf_rd_r=CSG2ZFTPB9KE6YR9ZCEP&pd_rd_wg=jIhrR&pd_rd_r=19a93118-43c0-41a0-8cdb-cb28bea142bd&pd_rd_i=B0BXGFFSL1&ref_=bfcm26_plat_B0BXGFFSL1&th=1'
    expect(cleanTrackingParams(url)).toBe(
      'https://www.amazon.ca/Logitech-resolution-auto-light-balance-privacy/dp/B0BXGFFSL1',
    )
    expect(
      cleanTrackingParams(
        'https://smile.amazon.co.uk/dp/B08N5WRWNW?psc=1&th=1',
      ),
    ).toBe('https://smile.amazon.co.uk/dp/B08N5WRWNW')
    expect(cleanTrackingParams('amazon.com/dp/B08N5WRWNW?th=1')).toBe(
      'amazon.com/dp/B08N5WRWNW',
    )
  })

  it('removes the entire query string from AliExpress URLs', () => {
    expect(
      cleanTrackingParams(
        'https://www.aliexpress.com/item/1005006123456789.html?spm=a2g0o.productlist.main.1&algo_pvid=abc&pdp_npi=4%40dis&gatewayAdapt=glo2usa',
      ),
    ).toBe('https://www.aliexpress.com/item/1005006123456789.html')
    expect(
      cleanTrackingParams(
        'https://m.aliexpress.us/item/1005006123456789.html?sourceType=1#reviews',
      ),
    ).toBe('https://m.aliexpress.us/item/1005006123456789.html#reviews')
  })

  it.each([
    [
      'https://www.ebay.ca/itm/123456789012?_trkparms=abc&itmmeta=xyz&hash=item1',
      'https://www.ebay.ca/itm/123456789012',
    ],
    [
      'https://www.etsy.com/listing/1234567/handmade-mug?ga_order=most_relevant&sts=1&ref=sr_gallery-1-1',
      'https://www.etsy.com/listing/1234567/handmade-mug',
    ],
    [
      'https://www.etsy.com/ca/listing/1234567/handmade-mug?click_key=abc',
      'https://www.etsy.com/ca/listing/1234567/handmade-mug',
    ],
    [
      'https://www.walmart.com/ip/Some-Product/123456?athbdg=L1600&from=/search',
      'https://www.walmart.com/ip/Some-Product/123456',
    ],
    [
      'https://www.instagram.com/p/C1abcDEF/?igsh=MWQ1ZGUxMzBkMA==',
      'https://www.instagram.com/p/C1abcDEF/',
    ],
    [
      'https://www.threads.net/@someone/post/C1abcDEF?xmt=AQGz',
      'https://www.threads.net/@someone/post/C1abcDEF',
    ],
    [
      'https://www.tiktok.com/@someone/video/7300000000000000000?is_from_webapp=1&sender_device=pc',
      'https://www.tiktok.com/@someone/video/7300000000000000000',
    ],
    [
      'https://x.com/someone/status/1720000000000000000?s=20&t=abcdef',
      'https://x.com/someone/status/1720000000000000000',
    ],
    [
      'https://www.reddit.com/r/nextjs/comments/abc123/some_title/?share_id=xyz&rdt=12345',
      'https://www.reddit.com/r/nextjs/comments/abc123/some_title/',
    ],
    [
      'https://www.linkedin.com/posts/someone_activity-7000-abcd?trackingId=xyz&lipi=abc',
      'https://www.linkedin.com/posts/someone_activity-7000-abcd',
    ],
    [
      'https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC?si=abc123&context=xyz',
      'https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC',
    ],
  ])(
    'removes the entire query string from content pages: %s',
    (url, expected) => {
      expect(cleanTrackingParams(url)).toBe(expected)
    },
  )

  it('keeps meaningful queries on non-content pages of path-scoped sites', () => {
    expect(
      cleanTrackingParams('https://www.ebay.ca/sch/i.html?_nkw=webcam'),
    ).toBe('https://www.ebay.ca/sch/i.html?_nkw=webcam')
    expect(
      cleanTrackingParams('https://www.etsy.com/search?q=mug&ref=search_bar'),
    ).toBe('https://www.etsy.com/search?q=mug')
    expect(
      cleanTrackingParams('https://x.com/search?q=nextjs&src=typed_query'),
    ).toBe('https://x.com/search?q=nextjs&src=typed_query')
    expect(
      cleanTrackingParams(
        'https://www.reddit.com/search/?q=nextjs&utm_source=x',
      ),
    ).toBe('https://www.reddit.com/search/?q=nextjs')
  })

  it.each([
    [
      'https://m.ebay.com/itm/123456789012?var=987654321&_trkparms=x',
      'https://m.ebay.com/itm/123456789012?var=987654321',
    ],
    [
      'https://www.etsy.com/listing/1234567/mug?variation0=111&variation1=222&ref=x',
      'https://www.etsy.com/listing/1234567/mug?variation0=111&variation1=222',
    ],
    [
      'https://www.instagram.com/p/C1abc/?img_index=3&igsh=x',
      'https://www.instagram.com/p/C1abc/?img_index=3',
    ],
    [
      'https://www.reddit.com/r/a/comments/abc/t/def/?context=3&share_id=x',
      'https://www.reddit.com/r/a/comments/abc/t/def/?context=3',
    ],
    [
      'https://old.reddit.com/r/a/comments/abc/t/?sort=new&utm_source=x',
      'https://old.reddit.com/r/a/comments/abc/t/?sort=new',
    ],
    [
      'https://www.linkedin.com/posts/x_activity-1?commentUrn=urn%3Ali%3Acomment%3A1&trackingId=y',
      'https://www.linkedin.com/posts/x_activity-1?commentUrn=urn%3Ali%3Acomment%3A1',
    ],
    [
      'https://open.spotify.com/episode/abc?si=x&t=1234',
      'https://open.spotify.com/episode/abc?t=1234',
    ],
  ])(
    'keeps params that change what the content page shows: %s',
    (url, expected) => {
      expect(cleanTrackingParams(url)).toBe(expected)
    },
  )

  it.each([
    [
      'https://twitter.com/i/web/status/1720000000000000000?s=20',
      'https://twitter.com/i/web/status/1720000000000000000',
    ],
    [
      'https://mobile.twitter.com/someone/status/1720000000000000000?s=20',
      'https://mobile.twitter.com/someone/status/1720000000000000000',
    ],
    [
      'https://www.reddit.com/comments/abc/?share_id=x',
      'https://www.reddit.com/comments/abc/',
    ],
    [
      'https://www.reddit.com/user/bob/comments/abc/t/?share_id=x',
      'https://www.reddit.com/user/bob/comments/abc/t/',
    ],
    [
      'https://www.linkedin.com/feed/update/urn:li:activity:7000/?trackingId=y',
      'https://www.linkedin.com/feed/update/urn:li:activity:7000/',
    ],
    [
      'https://m.tiktok.com/v/7300000000000000000.html?u_code=x',
      'https://m.tiktok.com/v/7300000000000000000.html',
    ],
    [
      'https://www.instagram.com/stories/someone/3200000000000000000/?igsh=x',
      'https://www.instagram.com/stories/someone/3200000000000000000/',
    ],
    [
      'https://www.instagram.com/someone/p/C1abc/?igsh=x',
      'https://www.instagram.com/someone/p/C1abc/',
    ],
    [
      'https://open.spotify.com/intl-de/track/4uLU6hMCjMI75M1A2tKUQC?si=x',
      'https://open.spotify.com/intl-de/track/4uLU6hMCjMI75M1A2tKUQC',
    ],
    [
      'https://www.walmart.ca/en/ip/some-product/123?from=x',
      'https://www.walmart.ca/en/ip/some-product/123',
    ],
    [
      'https://www.walmart.com.mx/ip/producto/123?from=x',
      'https://www.walmart.com.mx/ip/producto/123',
    ],
    [
      'https://www.threads.com/@someone/post/C1abc?xmt=x',
      'https://www.threads.com/@someone/post/C1abc',
    ],
    ['https://www.amazon.com./dp/B0?th=1', 'https://www.amazon.com./dp/B0'],
    ['//amazon.com/dp/B0?th=1', 'amazon.com/dp/B0'],
  ])('handles alternate hosts and URL forms: %s', (url, expected) => {
    expect(cleanTrackingParams(url)).toBe(expected)
  })

  it('keeps queries on non-store Amazon apps', () => {
    expect(
      cleanTrackingParams(
        'https://console.aws.amazon.com/ec2/home?region=us-east-1',
      ),
    ).toBe('https://console.aws.amazon.com/ec2/home?region=us-east-1')
    expect(
      cleanTrackingParams('https://music.amazon.com/albums/B0X?trackAsin=B0Y'),
    ).toBe('https://music.amazon.com/albums/B0X?trackAsin=B0Y')
  })

  it.each([
    'https://www.instagram.com/someone/?hl=en',
    'https://open.spotify.com/search?q=jazz',
    'https://www.tiktok.com/search?q=cats',
    'https://www.linkedin.com/jobs/search?keywords=react',
  ])('keeps queries on non-content pages: %s', (url) => {
    expect(cleanTrackingParams(url)).toBe(url)
  })

  it('does not strip all queries from look-alike hosts', () => {
    expect(
      cleanTrackingParams('https://notamazon.com/dp/1?keep=1&utm_source=x'),
    ).toBe('https://notamazon.com/dp/1?keep=1')
    expect(cleanTrackingParams('https://amazon.xyz/dp/1?keep=1')).toBe(
      'https://amazon.xyz/dp/1?keep=1',
    )
    expect(cleanTrackingParams('https://amazon.biz.ru/dp/1?keep=1')).toBe(
      'https://amazon.biz.ru/dp/1?keep=1',
    )
    expect(cleanTrackingParams('https://amazon.com.evil.com/dp/1?keep=1')).toBe(
      'https://amazon.com.evil.com/dp/1?keep=1',
    )
    expect(cleanTrackingParams('https://ebay.xyz/itm/1?keep=1')).toBe(
      'https://ebay.xyz/itm/1?keep=1',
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
