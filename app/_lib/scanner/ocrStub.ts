export interface OcrResult {
  url: string | null
  rawText?: string
}

export interface OcrEngine {
  extractUrl(image: Blob | File): Promise<OcrResult>
}

export type OcrExtractor = (image: Blob | File) => Promise<OcrResult>

export type OcrProvider = OcrExtractor | OcrEngine

export const defaultOcrEngine: OcrEngine = {
  async extractUrl(_image: Blob | File): Promise<OcrResult> {
    return { url: null }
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

export const extractUrlWithOcr: OcrExtractor = (image) =>
  activeOcrEngine.extractUrl(image)
