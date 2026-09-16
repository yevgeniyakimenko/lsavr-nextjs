export interface OcrResult {
  url: string | null
  rawText?: string
  error?: string
}

export type OcrStatusCallback = (status: string) => void

export interface OcrEngine {
  extractUrl(
    image: Blob | File,
    onStatusUpdate?: OcrStatusCallback,
  ): Promise<OcrResult>
  preload?(): Promise<void>
}

export type OcrExtractor = (
  image: Blob | File,
  onStatusUpdate?: OcrStatusCallback,
) => Promise<OcrResult>

export type OcrProvider = OcrExtractor | OcrEngine

export const defaultOcrEngine: OcrEngine = {
  async extractUrl(
    image: Blob | File,
    onStatusUpdate?: OcrStatusCallback,
  ): Promise<OcrResult> {
    if (typeof window !== 'undefined') {
      try {
        const { paddleOcrEngine } = await import(
          '@/_lib/scanner/paddleOcrEngine'
        )
        return await paddleOcrEngine.extractUrl(image, onStatusUpdate)
      } catch (err) {
        console.warn('PaddleOCR default extraction failed:', err)
        return {
          url: null,
          error:
            err instanceof Error
              ? err.message
              : 'PaddleOCR default extraction failed',
        }
      }
    }
    return { url: null }
  },
  async preload(): Promise<void> {
    if (typeof window !== 'undefined') {
      const { preloadPaddleOcr } = await import(
        '@/_lib/scanner/paddleOcrEngine'
      )
      await preloadPaddleOcr()
    }
  },
}

let activeOcrEngine: OcrEngine = defaultOcrEngine

export function setOcrEngine(provider: OcrProvider): void {
  if (typeof provider === 'function') {
    activeOcrEngine = { extractUrl: provider }
  } else if (provider && typeof provider.extractUrl === 'function') {
    activeOcrEngine = provider
  } else {
    activeOcrEngine = defaultOcrEngine
  }
}

export function resetOcrEngine(): void {
  activeOcrEngine = defaultOcrEngine
}

export async function preloadOcr(): Promise<void> {
  if (activeOcrEngine.preload) {
    try {
      await activeOcrEngine.preload()
    } catch (err) {
      console.warn('OCR background pre-warming deferred or failed:', err)
    }
  }
}

export const extractUrlWithOcr: OcrExtractor = (image, onStatusUpdate) =>
  activeOcrEngine.extractUrl(image, onStatusUpdate)
