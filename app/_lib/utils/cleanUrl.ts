const TRACKING_PARAMS = new Set([
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'fbclid',
  'gclid',
  'dclid',
  'msclkid',
  'mc_eid',
  'igshid',
  'ref',
  'ref_src',
  'ref_url',
  'si',
  'twclid',
  'ttclid',
  'wbraid',
  'gbraid',
  'yclid',
])

type StripAllQueryRule = {
  /** Matched against the lowercased hostname (without a trailing dot). */
  host: RegExp
  /** When set, the query is dropped only on matching paths. */
  path?: RegExp
  /** Hosts matching `host` that must be left alone (non-store apps, etc.). */
  excludeHost?: RegExp
  /** Params that change what the page shows (variant, timestamp, comment) and survive. */
  keep?: RegExp
}

const AMAZON_TLDS =
  '(com|ca|cn|de|eg|es|fr|ie|in|it|nl|pl|sa|se|sg|ae|co\\.(uk|jp|za)|com\\.(au|be|br|mx|tr))'
const ALIEXPRESS_TLDS = '(com|us|ru)'
const EBAY_TLDS =
  '(com|ca|at|be|ch|de|es|fr|ie|it|nl|ph|pl|co\\.uk|com\\.(au|hk|my|sg))'

/**
 * Sites whose query strings are tracking/session noise: the resource is fully
 * identified by the path, so the whole query is dropped (except for `keep`
 * params). Amazon and AliExpress apply site-wide; the others are limited to
 * content pages (products, posts, tracks) because their search and other pages
 * rely on the query.
 */
const STRIP_ALL_QUERY_RULES: StripAllQueryRule[] = [
  {
    host: new RegExp(`(^|\\.)amazon\\.${AMAZON_TLDS}$`),
    // AWS console, Amazon Music, Kindle web reader etc. need their queries.
    excludeHost:
      /(^|\.)(aws|music|read|developer|advertising|sellercentral)\.amazon\./,
  },
  { host: new RegExp(`(^|\\.)aliexpress\\.${ALIEXPRESS_TLDS}$`) },
  {
    host: new RegExp(`(^|\\.)ebay\\.${EBAY_TLDS}$`),
    path: /^\/itm\//,
    keep: /^var$/,
  },
  {
    host: /(^|\.)etsy\.com$/,
    path: /^(\/[a-z]{2}(-[a-z]{2})?)?\/listing\//,
    keep: /^variation\d+$/,
  },
  {
    host: /(^|\.)walmart\.(com|ca|com\.mx)$/,
    path: /^(\/[a-z]{2})?\/ip\//,
  },
  {
    host: /(^|\.)instagram\.com$/,
    path: /^(\/[^/]+)?\/(p|reel|reels|tv|stories)\//,
    keep: /^img_index$/,
  },
  { host: /(^|\.)threads\.(net|com)$/, path: /^\/@[^/]+\/post\// },
  {
    host: /(^|\.)tiktok\.com$/,
    path: /^(\/@[^/]+\/(video|photo)\/|\/v\/\d+)/,
  },
  {
    host: /(^|\.)(twitter|x)\.com$/,
    path: /^\/([^/]+|i(\/web)?)\/status\/\d+/,
  },
  {
    host: /(^|\.)reddit\.com$/,
    path: /^\/((r|u|user)\/[^/]+\/)?comments\//,
    keep: /^(context|sort)$/,
  },
  {
    host: /(^|\.)linkedin\.com$/,
    path: /^\/(posts|pulse|feed\/update)\//,
    keep: /^(commentUrn|replyUrn)$/,
  },
  {
    host: /^open\.spotify\.com$/,
    path: /^(\/intl-[a-z-]+)?\/(track|album|playlist|artist|episode|show)\//,
    keep: /^(t|highlight)$/,
  },
]

function findStripAllQueryRule(
  hostname: string,
  pathname: string,
): StripAllQueryRule | undefined {
  const host = hostname.toLowerCase().replace(/\.$/, '')
  return STRIP_ALL_QUERY_RULES.find(
    (rule) =>
      rule.host.test(host) &&
      !rule.excludeHost?.test(host) &&
      (!rule.path || rule.path.test(pathname)),
  )
}

function stripAllExceptKept(
  params: URLSearchParams,
  keep: RegExp | undefined,
): void {
  for (const key of new Set(params.keys())) {
    if (!keep?.test(key)) params.delete(key)
  }
}

function cleanSearchParams(params: URLSearchParams): void {
  const keysToDelete = new Set<string>()
  params.forEach((_, key) => {
    const lower = key.toLowerCase()
    if (
      TRACKING_PARAMS.has(lower) ||
      lower.startsWith('utm_') ||
      lower.startsWith('ref_')
    ) {
      keysToDelete.add(key)
    }
  })
  for (const key of keysToDelete) {
    params.delete(key)
  }
}

/**
 * Strips tracking query parameters (UTM, ad click IDs, referrals) and path-based referral segments.
 * Preserves all non-tracking query parameters and fragments, except on sites in
 * STRIP_ALL_QUERY_RULES, where the entire query string is removed.
 */
export function cleanTrackingParams(url: string): string {
  if (!url || typeof url !== 'string') return ''

  try {
    let parsed: URL
    let isSchemeless = false

    if (!url.includes('://')) {
      const hasDomain =
        /^(\/\/)?([a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+|localhost)(:\d+)?(\/|\?|#|$)/.test(
          url,
        )
      if (hasDomain) {
        parsed = new URL(`https://${url.replace(/^\/\//, '')}`)
        isSchemeless = true
      } else {
        throw new Error('Not a domain URL')
      }
    } else {
      parsed = new URL(url)
    }

    const stripRule = findStripAllQueryRule(parsed.hostname, parsed.pathname)
    if (stripRule) {
      stripAllExceptKept(parsed.searchParams, stripRule.keep)
    } else {
      cleanSearchParams(parsed.searchParams)
    }

    if (parsed.pathname.includes('/ref=')) {
      parsed.pathname = parsed.pathname.split('/ref=')[0]
    }

    if (!parsed.searchParams.toString()) {
      parsed.search = ''
    }

    let result = parsed.toString()
    if (result.endsWith('?')) {
      result = result.slice(0, -1)
    }
    if (isSchemeless) {
      result = result.replace(/^https:\/\//, '')
    }
    return result
  } catch (_e) {
    const [pathAndHash, queryPart] = url.split('?')
    let cleanedPath = pathAndHash
    if (cleanedPath.includes('/ref=')) {
      cleanedPath = cleanedPath.split('/ref=')[0]
    }
    if (!queryPart) {
      return cleanedPath
    }
    const [queryOnly, hashPart] = queryPart.split('#')
    const sp = new URLSearchParams(queryOnly)
    cleanSearchParams(sp)
    const cleanedQuery = sp.toString()
    const resultQuery = cleanedQuery ? `?${cleanedQuery}` : ''
    const resultHash = hashPart !== undefined ? `#${hashPart}` : ''
    return `${cleanedPath}${resultQuery}${resultHash}`
  }
}

export default cleanTrackingParams
