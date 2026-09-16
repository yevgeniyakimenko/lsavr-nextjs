import { normalizeScannedLink } from '@/_lib/scanner/pipeline'
import type { OcrEngine, OcrResult } from './ocrStub'

// Type-only import for PaddleOcrService so that bundling and SSR remain clean
type PaddleOcrServiceInstance = InstanceType<
  typeof import('ppu-paddle-ocr/web')['PaddleOcrService']
>

let paddleOcrInstance: PaddleOcrServiceInstance | null = null
let initPromise: Promise<PaddleOcrServiceInstance | null> | null = null
let activeInitToken: symbol | null = null

/**
 * Checks if the browser or network indicates data-saver mode.
 */
export function isSaveDataEnabled(): boolean {
  if (typeof navigator === 'undefined') return false
  const nav = navigator as unknown as {
    connection?: { saveData?: boolean }
  }
  return Boolean(nav.connection?.saveData)
}

/**
 * Returns true if the PaddleOCR service has completed initialization.
 */
export function isPaddleOcrReady(): boolean {
  return paddleOcrInstance !== null
}

/**
 * Returns true if the PaddleOCR service is currently loading models and compiling shaders.
 */
export function isPaddleOcrLoading(): boolean {
  return initPromise !== null && paddleOcrInstance === null
}

let ocrInferenceLock: Promise<unknown> = Promise.resolve()

/**
 * Resets the active PaddleOCR instance and initialization promise (primarily for test teardown).
 */
export async function resetPaddleOcrEngine(): Promise<void> {
  const inFlight = initPromise
  initPromise = null
  activeInitToken = null
  const instanceToDestroy = paddleOcrInstance
  paddleOcrInstance = null
  if (instanceToDestroy) {
    await instanceToDestroy.destroy().catch(() => {})
  } else if (inFlight) {
    try {
      const instance = await inFlight
      await instance?.destroy().catch(() => {})
    } catch {
      // Ignore initialization failure during reset
    }
  }
}

export interface PreloadOptions {
  force?: boolean
}

/**
 * Preload and warm up PaddleOCR with the V5_EN_MOBILE_MODEL preset.
 * Respects navigator.connection.saveData unless force is true.
 */
export async function preloadPaddleOcr(
  options?: PreloadOptions,
): Promise<PaddleOcrServiceInstance | null> {
  if (typeof window === 'undefined') {
    return null
  }

  if (paddleOcrInstance) {
    return paddleOcrInstance
  }

  if (initPromise) {
    return initPromise
  }

  // Avoid heavy model downloads (~12-15MB) on metered or data-saver connections unless forced
  if (isSaveDataEnabled() && !options?.force) {
    return null
  }

  const thisInitToken = Symbol('paddle-ocr-init')
  activeInitToken = thisInitToken

  initPromise = (async () => {
    try {
      const [ort, paddleWeb] = await Promise.all([
        import('onnxruntime-web'),
        import('ppu-paddle-ocr/web'),
      ])

      // Dynamically pin wasmPaths to match active onnxruntime-web version
      const ortVersion =
        ort.env?.versions?.web || ort.env?.versions?.common || '1.30.0'
      if (ort.env?.wasm && !ort.env.wasm.wasmPaths) {
        ort.env.wasm.wasmPaths = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${ortVersion}/dist/`
      }

      const { PaddleOcrService, V5_EN_MOBILE_MODEL } = paddleWeb
      const service = new PaddleOcrService({
        model: V5_EN_MOBILE_MODEL,
      })

      await service.initialize()
      if (activeInitToken !== thisInitToken) {
        await service.destroy().catch(() => {})
        return null
      }
      paddleOcrInstance = service
      return service
    } catch (err) {
      if (activeInitToken === thisInitToken) {
        initPromise = null
        activeInitToken = null
      }
      throw err
    }
  })()

  return initPromise
}

export const OCR_TIMEOUT_MS = 25000
export const OCR_INIT_TIMEOUT_MS = 30000

/**
 * Extracts a URL from an image using PaddleOCR.
 */
export async function extractUrl(
  image: Blob | File,
  onStatusUpdate?: (status: string) => void,
): Promise<OcrResult> {
  if (typeof window === 'undefined') {
    return { url: null }
  }

  if (!isPaddleOcrReady()) {
    onStatusUpdate?.(
      isPaddleOcrLoading() ? 'Finishing model load...' : 'Loading OCR model...',
    )
  }

  let initTimeoutId: ReturnType<typeof setTimeout> | undefined
  const initTimeoutPromise = new Promise<never>((_, reject) => {
    initTimeoutId = setTimeout(() => {
      reject(
        new Error(
          `OCR model loading timed out after ${OCR_INIT_TIMEOUT_MS / 1000}s`,
        ),
      )
    }, OCR_INIT_TIMEOUT_MS)
  })

  let service: PaddleOcrServiceInstance | null = null
  try {
    service = await Promise.race([
      preloadPaddleOcr({ force: true }),
      initTimeoutPromise,
    ])
  } catch (err) {
    await resetPaddleOcrEngine().catch(() => {})
    throw err
  } finally {
    if (initTimeoutId) {
      clearTimeout(initTimeoutId)
    }
  }

  if (!service) {
    return {
      url: null,
      error: 'OCR model unavailable or loading was cancelled',
    }
  }

  const arrayBuffer = await image.arrayBuffer()
  const runInferenceWithTimeout = async () => {
    let inferenceTimeoutId: ReturnType<typeof setTimeout> | undefined
    let activeService: PaddleOcrServiceInstance | null = null
    let recognizePromise: Promise<unknown> | null = null

    try {
      activeService = paddleOcrInstance
      if (!activeService) {
        let retryTimeoutId: ReturnType<typeof setTimeout> | undefined
        const retryTimeoutPromise = new Promise<never>((_, reject) => {
          retryTimeoutId = setTimeout(() => {
            reject(
              new Error(
                `OCR model loading timed out after ${OCR_INIT_TIMEOUT_MS / 1000}s`,
              ),
            )
          }, OCR_INIT_TIMEOUT_MS)
        })
        try {
          activeService = await Promise.race([
            preloadPaddleOcr({ force: true }),
            retryTimeoutPromise,
          ])
        } finally {
          if (retryTimeoutId) {
            clearTimeout(retryTimeoutId)
          }
        }
        if (!activeService) {
          throw new Error('OCR engine unavailable')
        }
      }

      onStatusUpdate?.('Analyzing text with OCR...')

      const timeoutPromise = new Promise<never>((_, reject) => {
        inferenceTimeoutId = setTimeout(() => {
          reject(
            new Error(
              `OCR extraction timed out after ${OCR_TIMEOUT_MS / 1000}s`,
            ),
          )
        }, OCR_TIMEOUT_MS)
      })

      recognizePromise = activeService.recognize(arrayBuffer)
      // Prevent unhandled rejection if timeoutPromise rejects first
      recognizePromise.catch(() => {})

      return (await Promise.race([recognizePromise, timeoutPromise])) as {
        text?: string
      }
    } catch (err) {
      const instanceToOrphan = activeService ?? paddleOcrInstance
      paddleOcrInstance = null
      initPromise = null
      activeInitToken = null

      if (recognizePromise && instanceToOrphan) {
        recognizePromise
          .finally(() => instanceToOrphan.destroy().catch(() => {}))
          .catch(() => {})
      } else if (instanceToOrphan) {
        await instanceToOrphan.destroy().catch(() => {})
      }

      throw err
    } finally {
      if (inferenceTimeoutId) {
        clearTimeout(inferenceTimeoutId)
      }
    }
  }

  const currentInference = ocrInferenceLock
    .catch(() => {})
    .then(runInferenceWithTimeout)
  ocrInferenceLock = currentInference.catch(() => {})

  const result = await currentInference
  const rawText = result?.text || ''
  const extractedUrl = normalizeScannedLink(rawText)

  return {
    url: extractedUrl,
    rawText: rawText || undefined,
  }
}

export const paddleOcrEngine: OcrEngine = {
  extractUrl,
  async preload(): Promise<void> {
    await preloadPaddleOcr()
  },
}
