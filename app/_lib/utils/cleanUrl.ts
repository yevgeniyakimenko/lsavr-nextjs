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
 * Preserves all non-tracking query parameters and fragments.
 */
export function cleanTrackingParams(url: string): string {
  if (!url || typeof url !== 'string') return ''

  try {
    let parsed: URL
    let isSchemeless = false

    if (!url.includes('://')) {
      const hasDomain =
        /^(https?:\/\/)?([a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+|localhost)(:\d+)?(\/|\?|#|$)/.test(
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

    cleanSearchParams(parsed.searchParams)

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
