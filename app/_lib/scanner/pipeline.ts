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
  let cleaned = candidate
    .trim()
    .replace(/^[<(["'`]+|[>"'`]+$/g, '')
    .replace(/[.,;:!]+$/, '')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
  while (true) {
    if (cleaned.endsWith(')')) {
      const openCount = (cleaned.match(/\(/g) || []).length
      const closeCount = (cleaned.match(/\)/g) || []).length
      if (closeCount > openCount) {
        cleaned = cleaned.slice(0, -1).replace(/[.,;:!]+$/, '')
        continue
      }
    }
    if (cleaned.endsWith(']')) {
      const openCount = (cleaned.match(/\[/g) || []).length
      const closeCount = (cleaned.match(/\]/g) || []).length
      if (closeCount > openCount) {
        cleaned = cleaned.slice(0, -1).replace(/[.,;:!]+$/, '')
        continue
      }
    }
    break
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
  if (isSchemelessDomain(cleaned)) {
    const withHttps = `https://${cleaned}`
    if (isUrl(withHttps)) {
      return withHttps
    }
  }

  // 3. Embedded URL within surrounding text (e.g. OCR text or notes in QR)
  const match = text.match(/(https?:\/\/[^\s<>"'`]+|www\.[^\s<>"'`]+)/i)
  if (match) {
    let candidate = cleanCandidateUrl(match[0])
    if (/^www\./i.test(candidate)) {
      candidate = `https://${candidate}`
    }
    if (isUrl(candidate)) {
      return candidate
    }
  }

  return null
}

export async function scanImagePipeline(
  image: Blob | File,
  ocrProvider: OcrProvider = extractUrlWithOcr,
): Promise<ScanResult> {
  if (!image || !(image instanceof Blob) || image.size === 0) {
    return {
      success: false,
      error: 'Invalid or empty image provided',
    }
  }

  try {
    // Stage 1: Client-Side Barcode / QR Code Decode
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
    const ocrResult: OcrResult =
      typeof ocrProvider === 'function'
        ? await ocrProvider(image)
        : await ocrProvider.extractUrl(image)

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

    return {
      success: false,
      rawText: barcode ?? rawOcrText,
    }
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unknown scan error',
    }
  }
}
