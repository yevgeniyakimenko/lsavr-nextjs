import cleanCandidateUrl from './cleanCandidateUrl'
import isUrl from './isUrl'

export interface SharedLinkData {
  link: string
  description: string
}

// Strip extracted URL and leftover markdown/bracket syntax from text
const cleanTextDescription = (
  rawText: string,
  link: string,
  textUrlMatch: RegExpMatchArray | null,
) => {
  let text = rawText
  if (textUrlMatch && typeof textUrlMatch.index === 'number') {
    const start = textUrlMatch.index
    const end = start + textUrlMatch[0].length
    let removeStart = start
    // If preceded by opening bracket/quote, include it in removal
    if (removeStart > 0 && /^[<(["'`]$/.test(text[removeStart - 1])) {
      removeStart--
    }
    text = `${text.slice(0, removeStart)} ${text.slice(end)}`
  }
  if (link) {
    text = text.replace(link, '')
    const noProto = link.replace(/^https?:\/\//i, '')
    if (noProto) {
      text = text.replace(noProto, '')
    }
  }
  // Remove markdown empty brackets and leftover syntax like () or []
  text = text.replace(/\(\s*\)|\[\s*\]|<\s*>/g, '')
  // Normalize colons left behind by removed URLs (e.g. "Recipe: - delicious" -> "Recipe — delicious")
  text = text.replace(/:\s*[-—]/g, ' —')
  // Trim dangling brackets, colons, dashes from edges
  text = text.replace(/^[<([“"'\s:—-]+|[>\])”"'\s:—-]+$/g, '')
  text = text.replace(/\s+/g, ' ').trim()
  return text
}

export function extractSharedLink(params: {
  url?: string | null
  text?: string | null
  title?: string | null
  link?: string | null
}): SharedLinkData {
  const rawUrl = params.url?.trim() || params.link?.trim() || ''
  const rawText = params.text?.trim() || ''
  const rawTitle = params.title?.trim() || ''

  // URL matching regex
  const urlRegex = /(https?:\/\/[^\s]+)/i

  let link = ''
  const descriptionParts: string[] = []

  // 1. Try explicit url parameter
  if (rawUrl) {
    const cleaned = cleanCandidateUrl(rawUrl)
    if (isUrl(cleaned)) {
      link = cleaned
    } else if (
      (cleaned.includes('.') || cleaned.startsWith('localhost')) &&
      isUrl(`https://${cleaned}`)
    ) {
      link = `https://${cleaned}`
    } else {
      const match = rawUrl.match(urlRegex)
      if (match) {
        link = cleanCandidateUrl(match[0])
      }
    }

    // If rawUrl did not yield a link, or contained text notes in addition to the URL, preserve notes
    const urlText = link
      ? cleanTextDescription(rawUrl, link, rawUrl.match(urlRegex))
      : rawUrl
    if (urlText) {
      descriptionParts.push(urlText)
    }
  }

  // 2. Check text parameter
  if (rawText) {
    const textUrlMatch = rawText.match(urlRegex)
    if (!link) {
      if (textUrlMatch) {
        link = cleanCandidateUrl(textUrlMatch[0])
      } else {
        const cleanedText = cleanCandidateUrl(rawText)
        if (isUrl(cleanedText)) {
          link = cleanedText
        } else if (
          (cleanedText.startsWith('www.') ||
            (cleanedText.includes('.') && !cleanedText.includes(' '))) &&
          isUrl(`https://${cleanedText}`)
        ) {
          link = `https://${cleanedText}`
        }
      }
    }

    // Strip extracted URL from rawText and sanitize leftover syntax/punctuation
    const textWithoutUrl = cleanTextDescription(rawText, link, textUrlMatch)

    // Even if no URL was found or if text remained after removing URL, preserve user notes
    if (textWithoutUrl) {
      descriptionParts.push(textWithoutUrl)
    }
  }

  // 3. Add title if present and not matching the link
  const normalizedLink = link.toLowerCase().replace(/\/$/, '')
  const normalizedTitle = rawTitle.toLowerCase().replace(/\/$/, '')
  if (rawTitle && normalizedTitle !== normalizedLink) {
    descriptionParts.unshift(rawTitle)
  }

  // Filter empty, duplicate (case-insensitive), and URL fragments from description
  const seen = new Set<string>()
  const uniqueParts = descriptionParts.filter((part) => {
    const trimmed = part.trim()
    if (!trimmed) return false
    const lower = trimmed.toLowerCase()
    const lowerNoSlash = lower.replace(/\/$/, '')
    if (lowerNoSlash === normalizedLink) return false
    if (seen.has(lower)) return false
    seen.add(lower)
    return true
  })

  let description = uniqueParts.join(' — ')
  if (description.length > 512) {
    description = description.slice(0, 512).trim()
  }

  return {
    link,
    description,
  }
}

export interface ParsedShareData {
  extractedLink: string
  extractedDesc: string
}

export function parseShareParams(
  query: string | URLSearchParams,
): ParsedShareData | null {
  const queryString =
    typeof query === 'string'
      ? query.includes('?')
        ? query.slice(query.indexOf('?') + 1)
        : query
      : query
  const searchParams =
    typeof queryString === 'string'
      ? new URLSearchParams(queryString)
      : queryString

  const urlParam = searchParams.get('url')
  const textParam = searchParams.get('text')
  const titleParam = searchParams.get('title')
  const linkParam = searchParams.get('link')

  // Defensive fallback: if shared URL had query params but wasn't URL-encoded by a shortcut,
  // reassemble any orphaned query params that aren't our known share params.
  let effectiveUrl = urlParam || linkParam
  if (
    effectiveUrl &&
    (effectiveUrl.startsWith('http://') || effectiveUrl.startsWith('https://'))
  ) {
    const orphaned = new URLSearchParams()
    for (const [key, value] of searchParams.entries()) {
      if (!['url', 'text', 'title', 'link'].includes(key)) {
        orphaned.append(key, value)
      }
    }
    const orphanedParams = orphaned.toString()
    if (orphanedParams) {
      const hashIndex = effectiveUrl.indexOf('#')
      if (hashIndex !== -1) {
        const base = effectiveUrl.slice(0, hashIndex)
        const hash = effectiveUrl.slice(hashIndex)
        effectiveUrl = `${base}${base.includes('?') ? '&' : '?'}${orphanedParams}${hash}`
      } else {
        effectiveUrl = `${effectiveUrl}${effectiveUrl.includes('?') ? '&' : '?'}${orphanedParams}`
      }
    }
  }

  if (effectiveUrl || textParam || titleParam) {
    const { link: extractedLink, description: extractedDesc } =
      extractSharedLink({
        url: effectiveUrl,
        text: textParam,
        title: titleParam,
      })

    if (extractedLink || extractedDesc) {
      return { extractedLink, extractedDesc }
    }
  }

  return null
}
