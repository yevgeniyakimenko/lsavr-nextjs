import { decodeBarcodeFromImage } from '@/_lib/scanner/barcodeScanner'
import {
  extractUrlWithOcr,
  type OcrProvider,
  type OcrResult,
} from '@/_lib/scanner/ocrStub'
import isUrl from '@/_lib/utils/isUrl'

export interface ScanResult {
  success: boolean
  url?: string
  rawText?: string
  source?: 'barcode' | 'ocr'
  error?: string
}

// Clean surrounding brackets, quotes, and punctuation without breaking balanced parentheses or brackets
export function cleanCandidateUrl(candidate: string): string {
  let cleaned = candidate.replace(/[\u200B-\u200D\uFEFF]/g, '').trim()

  while (true) {
    const prev = cleaned
    cleaned = cleaned
      .replace(/[.,;:!?\u3002\uFF0C\u3001\uFF01\uFF1F]+$/, '')
      .replace(/^[<({["'`“”‘’«»‹›¿¡「『【（]+|[>"'`“”‘’«»‹›」』】）]+$/gu, '')
      .replace(/[.,;:!?\u3002\uFF0C\u3001\uFF01\uFF1F]+$/, '')
      .trim()

    if (cleaned.endsWith(')')) {
      const openCount = (cleaned.match(/\(/g) || []).length
      const closeCount = (cleaned.match(/\)/g) || []).length
      if (closeCount > openCount) {
        cleaned = cleaned
          .slice(0, -1)
          .replace(/[.,;:!?\u3002\uFF0C\u3001\uFF01\uFF1F]+$/, '')
          .trim()
      }
    }
    if (cleaned.endsWith(']')) {
      const openCount = (cleaned.match(/\[/g) || []).length
      const closeCount = (cleaned.match(/\]/g) || []).length
      if (closeCount > openCount) {
        cleaned = cleaned
          .slice(0, -1)
          .replace(/[.,;:!?\u3002\uFF0C\u3001\uFF01\uFF1F]+$/, '')
          .trim()
      }
    }
    if (cleaned.endsWith('}')) {
      const openCount = (cleaned.match(/\{/g) || []).length
      const closeCount = (cleaned.match(/\}/g) || []).length
      if (closeCount > openCount) {
        cleaned = cleaned
          .slice(0, -1)
          .replace(/[.,;:!?\u3002\uFF0C\u3001\uFF01\uFF1F]+$/, '')
          .trim()
      }
    }

    if (cleaned === prev) {
      break
    }
  }

  return cleaned
}

export function isSchemelessDomain(str: string): boolean {
  if (!str || str.includes(' ') || str.includes('@')) return false
  if (
    /^([a-zA-Z][a-zA-Z0-9+.-]*:\/\/|mailto:|tel:|javascript:|sms:|data:)/i.test(
      str,
    )
  ) {
    return false
  }
  const hostPart = str.split(/[/?#]/)[0]
  const [domain, port] = hostPart.split(':')
  if (port && !/^\d+$/.test(port)) return false
  const lowerDomain = domain.toLowerCase()
  if (lowerDomain === 'localhost') return true
  if (/^(\d{1,3}\.){3}\d{1,3}$/.test(domain)) {
    const octets = domain.split('.').map(Number)
    return octets.every((n) => n >= 0 && n <= 255)
  }
  return /^([a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}$/.test(
    domain,
  )
}

export const COMMON_NON_DOMAIN_EXTENSIONS = new Set([
  // Web & Code
  'js',
  'mjs',
  'cjs',
  'ts',
  'mts',
  'cts',
  'jsx',
  'tsx',
  'vue',
  'svelte',
  'wasm',
  'map',
  'html',
  'htm',
  'css',
  'scss',
  'sass',
  'less',
  'json',
  'json5',
  'md',
  'markdown',
  'txt',
  'csv',
  'tsv',
  'xml',
  'yaml',
  'yml',
  // Documents & Office
  'pdf',
  'doc',
  'docx',
  'xls',
  'xlsx',
  'ppt',
  'pptx',
  'odt',
  'rtf',
  // Scripts & Languages
  'py',
  'go',
  'rs',
  'cpp',
  'cxx',
  'hpp',
  'java',
  'jar',
  'class',
  'sh',
  'bash',
  'zsh',
  'sql',
  'rb',
  'php',
  // Images
  'png',
  'jpg',
  'jpeg',
  'gif',
  'svg',
  'webp',
  'ico',
  'bmp',
  'tiff',
  // Binaries & Archives
  'zip',
  'tar',
  'gz',
  '7z',
  'rar',
  'exe',
  'dmg',
  'apk',
  'bin',
  'iso',
  // Config & Logs
  'log',
  'env',
  'lock',
  'toml',
  'ini',
  'cfg',
  'conf',
])

export const COMMON_DOMAIN_ALLOWLIST = new Set([
  'arduino.cc',
  'brew.sh',
  'bun.sh',
  'ohmyz.sh',
  'socket.sh',
  'zed.sh',
])

export const COMMON_DOMAIN_SH_ALLOWLIST = COMMON_DOMAIN_ALLOWLIST

export const COMMON_CC_SECOND_LEVEL_DOMAINS = new Set([
  'com',
  'gov',
  'edu',
  'org',
  'co',
  'net',
  'mil',
  'ac',
])

export function isCommonNonDomainFile(token: string): boolean {
  const hostPart = token.split(/[/?#:]/)[0].toLowerCase()
  if (COMMON_DOMAIN_ALLOWLIST.has(hostPart)) return false

  const parts = hostPart.split('.')
  if (parts.length < 2) return false

  // Multi-level ccSLD (e.g. senado.gov.py, site.com.py) is a domain, not a local file
  if (parts.length > 2) {
    const secondToLast = parts[parts.length - 2]
    if (COMMON_CC_SECOND_LEVEL_DOMAINS.has(secondToLast)) {
      return false
    }
  }

  const ext = parts.pop()?.toLowerCase()
  return Boolean(ext && COMMON_NON_DOMAIN_EXTENSIONS.has(ext))
}

export function normalizeScannedLink(text?: string | null): string | null {
  if (!text || typeof text !== 'string') {
    return null
  }

  const cleaned = cleanCandidateUrl(text)

  // 1. Direct match if already a valid URL with protocol
  if (isUrl(cleaned)) {
    return cleaned
  }

  // 2. Domain-like strings missing protocol (e.g. www.example.com, github.com/user)
  if (isSchemelessDomain(cleaned) && !isCommonNonDomainFile(cleaned)) {
    const withHttps = `https://${cleaned}`
    if (isUrl(withHttps)) {
      return withHttps
    }
  }

  // 3. Embedded URL within surrounding text (e.g. OCR text or notes in QR)
  const urlMatches = text.matchAll(
    /(https?:\/\/[^\s<>"'`“”‘’«»‹›「」『』【】（）。、，！？\u3000]+|www\.[^\s<>"'`“”‘’«»‹›「」『』【】（）。、，！？\u3000]+)/gi,
  )
  for (const match of urlMatches) {
    let candidate = cleanCandidateUrl(match[0])
    if (/^www\./i.test(candidate)) {
      candidate = `https://${candidate}`
    }
    if (isUrl(candidate)) {
      return candidate
    }
  }

  // 4. Token scan for schemeless domains within multi-word surrounding text
  const tokens = text.split(/\s+/)
  for (const token of tokens) {
    const cleanedToken = cleanCandidateUrl(token)
    if (isUrl(cleanedToken)) {
      return cleanedToken
    }
    if (isSchemelessDomain(cleanedToken)) {
      if (isCommonNonDomainFile(cleanedToken)) {
        continue
      }
      // Reject sentence boundaries missing a space (e.g. "review.Next", "done.Please", "Hello John.Doe")
      // where a label is followed by a capitalized pseudo-TLD without a path
      const hostPart = cleanedToken.split(/[/?#:]/)[0]
      const parts = hostPart.split('.')
      const tld = parts[parts.length - 1]
      if (
        !cleanedToken.includes('/') &&
        /^[A-Z]/.test(tld) &&
        !COMMON_CC_SECOND_LEVEL_DOMAINS.has(tld.toLowerCase())
      ) {
        continue
      }
      const withHttps = `https://${cleanedToken}`
      if (isUrl(withHttps)) {
        return withHttps
      }
    }
  }

  return null
}

export type ScanStatusCallback = (status: string) => void

export interface ScanPipelineOptions {
  ocrProvider?: OcrProvider
  onStatusUpdate?: ScanStatusCallback
}

export async function scanImagePipeline(
  image: Blob | File,
  providerOrOptions?: OcrProvider | ScanPipelineOptions,
  legacyStatusCallback?: ScanStatusCallback,
): Promise<ScanResult> {
  if (!image || !(image instanceof Blob) || image.size === 0) {
    return {
      success: false,
      error: 'Invalid or empty image provided',
    }
  }

  let ocrProvider: OcrProvider = extractUrlWithOcr
  let onStatusUpdate: ScanStatusCallback | undefined

  if (
    providerOrOptions &&
    typeof providerOrOptions === 'object' &&
    !('extractUrl' in providerOrOptions)
  ) {
    const opts = providerOrOptions as ScanPipelineOptions
    if (opts.ocrProvider) ocrProvider = opts.ocrProvider
    onStatusUpdate = opts.onStatusUpdate ?? legacyStatusCallback
  } else if (providerOrOptions) {
    ocrProvider = providerOrOptions as OcrProvider
    onStatusUpdate = legacyStatusCallback
  } else {
    onStatusUpdate = legacyStatusCallback
  }

  try {
    // Stage 1: Client-Side Barcode / QR Code Decode
    onStatusUpdate?.('Scanning for barcode or QR code...')
    const barcode = await decodeBarcodeFromImage(image)
    if (barcode) {
      const normalized = normalizeScannedLink(barcode)
      if (normalized) {
        return {
          success: true,
          url: normalized,
          rawText: barcode,
          source: 'barcode',
        }
      }
    }

    // Stage 2: OCR Extractor Hook (Pluggable)
    onStatusUpdate?.('Preparing OCR...')
    const ocrResult: OcrResult =
      typeof ocrProvider === 'function'
        ? await ocrProvider(image, onStatusUpdate)
        : await ocrProvider.extractUrl(image, onStatusUpdate)

    const rawOcrText = ocrResult?.rawText || ocrResult?.url || undefined
    const normalizedOcr =
      normalizeScannedLink(ocrResult?.url) ||
      normalizeScannedLink(ocrResult?.rawText)

    if (normalizedOcr) {
      return {
        success: true,
        url: normalizedOcr,
        rawText: rawOcrText,
        source: 'ocr',
      }
    }

    if (ocrResult?.error) {
      return {
        success: false,
        error: ocrResult.error,
        rawText: rawOcrText ?? (barcode || undefined),
      }
    }

    return {
      success: false,
      rawText: rawOcrText ?? (barcode || undefined),
    }
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unknown scan error',
    }
  }
}
