import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mockInitialize = vi.fn().mockResolvedValue(undefined)
const mockDestroy = vi.fn().mockResolvedValue(undefined)
const mockRecognize = vi.fn()

class MockPaddleOcrService {
  options: unknown
  isDestroyed = false
  constructor(options?: unknown) {
    this.options = options
  }
  initialize = mockInitialize
  destroy = vi.fn().mockImplementation(async () => {
    this.isDestroyed = true
    await mockDestroy()
  })
  recognize = vi.fn().mockImplementation(async (...args: unknown[]) => {
    if (this.isDestroyed) {
      throw new Error(
        'Initialization is handled proactively in PaddleOcrService. Call initialize() instead.',
      )
    }
    return mockRecognize(...args)
  })
}

vi.mock('ppu-paddle-ocr/web', () => ({
  PaddleOcrService: MockPaddleOcrService,
  V5_EN_MOBILE_MODEL: 'mock_v5_en_mobile_model',
}))

const mockOrtEnv: { wasm: { wasmPaths?: string }; versions: { web: string } } =
  {
    wasm: {},
    versions: { web: '1.30.0' },
  }

vi.mock('onnxruntime-web', () => ({
  env: mockOrtEnv,
}))

import {
  extractUrl,
  isPaddleOcrLoading,
  isPaddleOcrReady,
  isSaveDataEnabled,
  OCR_TIMEOUT_MS,
  paddleOcrEngine,
  preloadPaddleOcr,
  resetPaddleOcrEngine,
} from './paddleOcrEngine'

describe('paddleOcrEngine', () => {
  beforeEach(async () => {
    await resetPaddleOcrEngine()
    vi.clearAllMocks()
    mockOrtEnv.wasm = {}
    mockInitialize.mockResolvedValue(undefined)
    mockDestroy.mockResolvedValue(undefined)
    mockRecognize.mockResolvedValue({
      text: 'Visit https://example.com/welcome for info',
    })
    vi.stubGlobal('window', {})
    vi.stubGlobal('navigator', {})
  })

  afterEach(async () => {
    await resetPaddleOcrEngine()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  describe('isSaveDataEnabled', () => {
    it('returns false when navigator.connection is undefined', () => {
      vi.stubGlobal('navigator', {})
      expect(isSaveDataEnabled()).toBe(false)
    })

    it('returns true when navigator.connection.saveData is true', () => {
      vi.stubGlobal('navigator', {
        connection: { saveData: true },
      })
      expect(isSaveDataEnabled()).toBe(true)
    })

    it('returns false when navigator.connection.saveData is false', () => {
      vi.stubGlobal('navigator', {
        connection: { saveData: false },
      })
      expect(isSaveDataEnabled()).toBe(false)
    })
  })

  describe('Engine lifecycle and initial state', () => {
    it('initial state has ready=false and loading=false', () => {
      expect(isPaddleOcrReady()).toBe(false)
      expect(isPaddleOcrLoading()).toBe(false)
    })

    it('exports 25s inference timeout for reliable mobile CPU WebAssembly fallback', () => {
      expect(OCR_TIMEOUT_MS).toBe(25000)
    })

    it('provides paddleOcrEngine conforming to OcrEngine interface', () => {
      expect(paddleOcrEngine).toBeDefined()
      expect(typeof paddleOcrEngine.extractUrl).toBe('function')
    })
  })

  describe('SSR and Data-Saver guards', () => {
    it('returns null during SSR / when window is undefined', async () => {
      const originalWindow = globalThis.window
      // @ts-expect-error simulate SSR
      delete globalThis.window

      try {
        const result = await preloadPaddleOcr()
        expect(result).toBeNull()

        const mockBlob = new Blob(['fake image data'], { type: 'image/png' })
        const extractResult = await extractUrl(mockBlob)
        expect(extractResult).toEqual({ url: null })
      } finally {
        globalThis.window = originalWindow
      }
    })

    it('skips preloading if saveData is enabled and not forced', async () => {
      vi.stubGlobal('navigator', {
        connection: { saveData: true },
      })

      const result = await preloadPaddleOcr()
      expect(result).toBeNull()
      expect(isPaddleOcrReady()).toBe(false)
      expect(isPaddleOcrLoading()).toBe(false)
      expect(mockInitialize).not.toHaveBeenCalled()
    })

    it('bypasses saveData when force is true', async () => {
      vi.stubGlobal('navigator', {
        connection: { saveData: true },
      })

      const result = await preloadPaddleOcr({ force: true })
      expect(result).not.toBeNull()
      expect(isPaddleOcrReady()).toBe(true)
      expect(mockInitialize).toHaveBeenCalledTimes(1)
    })
  })

  describe('Preloading and singleton lifecycle', () => {
    it('initializes service, configures wasm paths, and sets ready=true', async () => {
      expect(isPaddleOcrReady()).toBe(false)

      const service = await preloadPaddleOcr()
      expect(service).toBeDefined()
      expect(mockInitialize).toHaveBeenCalledTimes(1)
      expect(isPaddleOcrReady()).toBe(true)
      expect(isPaddleOcrLoading()).toBe(false)
      expect(mockOrtEnv.wasm.wasmPaths).toContain(
        'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.30.0/dist/',
      )
    })

    it('deduplicates concurrent preloadPaddleOcr calls into a single initialization', async () => {
      let resolveInit!: () => void
      const initStarted = new Promise<void>((ready) => {
        mockInitialize.mockImplementationOnce(
          () =>
            new Promise<void>((resolve) => {
              resolveInit = resolve
              ready()
            }),
        )
      })

      const p1 = preloadPaddleOcr()
      const p2 = preloadPaddleOcr()

      await initStarted
      expect(isPaddleOcrLoading()).toBe(true)

      resolveInit()
      const [s1, s2] = await Promise.all([p1, p2])
      expect(s1).toBe(s2)
      expect(mockInitialize).toHaveBeenCalledTimes(1)
      expect(isPaddleOcrReady()).toBe(true)
    })

    it('returns cached instance on subsequent calls without re-initializing', async () => {
      const first = await preloadPaddleOcr()
      const second = await preloadPaddleOcr()

      expect(first).toBe(second)
      expect(mockInitialize).toHaveBeenCalledTimes(1)
    })

    it('clears initPromise on initialization failure so retrying is possible', async () => {
      mockInitialize.mockRejectedValueOnce(
        new Error('Network error loading weights'),
      )

      await expect(preloadPaddleOcr()).rejects.toThrow(
        'Network error loading weights',
      )
      expect(isPaddleOcrReady()).toBe(false)
      expect(isPaddleOcrLoading()).toBe(false)

      // Retry should proceed again
      mockInitialize.mockResolvedValueOnce(undefined)
      const service = await preloadPaddleOcr()
      expect(service).toBeDefined()
      expect(isPaddleOcrReady()).toBe(true)
    })

    it('resets engine and calls destroy() on active service', async () => {
      await preloadPaddleOcr()
      expect(isPaddleOcrReady()).toBe(true)

      await resetPaddleOcrEngine()
      expect(mockDestroy).toHaveBeenCalledTimes(1)
      expect(isPaddleOcrReady()).toBe(false)
      expect(isPaddleOcrLoading()).toBe(false)
    })

    it('destroys superseded service when resetPaddleOcrEngine is called while init is in-flight and second init starts', async () => {
      let resolveFirst!: () => void
      const firstInitStarted = new Promise<void>((ready) => {
        mockInitialize.mockImplementationOnce(
          () =>
            new Promise<void>((resolve) => {
              resolveFirst = resolve
              ready()
            }),
        )
      })

      // Start first init
      const firstInit = preloadPaddleOcr()
      await firstInitStarted
      expect(isPaddleOcrLoading()).toBe(true)

      // Reset while first init is in-flight
      const resetP = resetPaddleOcrEngine()

      // Start second init before first finishes
      mockInitialize.mockResolvedValueOnce(undefined)
      const secondInit = preloadPaddleOcr()

      // First resolves now
      resolveFirst()
      await firstInit
      await resetP
      const secondService = await secondInit

      // The first service must have been destroyed upon completion since it was superseded
      expect(mockDestroy).toHaveBeenCalledTimes(1)
      expect(secondService).toBeDefined()
      expect(isPaddleOcrReady()).toBe(true)
    })
  })

  describe('extractUrl', () => {
    it('reports "Loading OCR model..." on cold start when not yet preloaded', async () => {
      const statuses: string[] = []
      const dummyBlob = new Blob(['image-content'], { type: 'image/jpeg' })

      const result = await extractUrl(dummyBlob, (status) =>
        statuses.push(status),
      )

      expect(statuses).toEqual([
        'Loading OCR model...',
        'Analyzing text with OCR...',
      ])
      expect(result.url).toBe('https://example.com/welcome')
      expect(result.rawText).toContain('https://example.com/welcome')
    })

    it('reports "Finishing model load..." if model initialization is in-flight', async () => {
      let resolveInit!: () => void
      const initStarted = new Promise<void>((ready) => {
        mockInitialize.mockImplementationOnce(
          () =>
            new Promise<void>((resolve) => {
              resolveInit = resolve
              ready()
            }),
        )
      })

      // Start pre-warm
      const preloadP = preloadPaddleOcr()
      await initStarted
      expect(isPaddleOcrLoading()).toBe(true)

      const statuses: string[] = []
      const dummyBlob = new Blob(['image-content'], { type: 'image/jpeg' })

      const extractP = extractUrl(dummyBlob, (s) => statuses.push(s))

      expect(statuses).toContain('Finishing model load...')

      resolveInit()
      await preloadP
      const result = await extractP

      expect(statuses).toEqual([
        'Finishing model load...',
        'Analyzing text with OCR...',
      ])
      expect(result.url).toBe('https://example.com/welcome')
    })

    it('extracts and normalizes URL from OCR result text', async () => {
      mockRecognize.mockResolvedValueOnce({
        text: 'Join the community at github.com/facebook/react today!',
      })

      const dummyBlob = new Blob(['image-content'], { type: 'image/jpeg' })
      const result = await extractUrl(dummyBlob)

      expect(result.url).toBe('https://github.com/facebook/react')
      expect(result.rawText).toBe(
        'Join the community at github.com/facebook/react today!',
      )
    })

    it('returns url=null when OCR recognizes text without URLs', async () => {
      mockRecognize.mockResolvedValueOnce({
        text: 'Just an ordinary invoice without any links or domains',
      })

      const dummyBlob = new Blob(['image-content'], { type: 'image/jpeg' })
      const result = await extractUrl(dummyBlob)

      expect(result.url).toBeNull()
      expect(result.rawText).toBe(
        'Just an ordinary invoice without any links or domains',
      )
    })

    it('propagates error when service.recognize() throws', async () => {
      mockRecognize.mockRejectedValueOnce(
        new Error('WebGPU out-of-memory error during inference'),
      )

      const dummyBlob = new Blob(['image-content'], { type: 'image/jpeg' })
      await expect(extractUrl(dummyBlob)).rejects.toThrow(
        'WebGPU out-of-memory error during inference',
      )
    })

    it('resets engine and recovers on a fresh instance when recognize() throws a fatal error', async () => {
      await preloadPaddleOcr()
      expect(isPaddleOcrReady()).toBe(true)

      mockRecognize.mockRejectedValueOnce(
        new Error('WebGPU device lost or out of memory'),
      )
      mockRecognize.mockResolvedValueOnce({
        text: 'Visit https://recovered-after-crash.example.com',
      })

      const dummyBlob1 = new Blob(['image-crash'], { type: 'image/jpeg' })
      const dummyBlob2 = new Blob(['image-recover'], { type: 'image/jpeg' })

      await expect(extractUrl(dummyBlob1)).rejects.toThrow(
        'WebGPU device lost or out of memory',
      )

      expect(isPaddleOcrReady()).toBe(false)

      const res = await extractUrl(dummyBlob2)
      expect(res.url).toBe('https://recovered-after-crash.example.com')
      expect(isPaddleOcrReady()).toBe(true)
    })

    it('times out and rejects when recognition exceeds OCR_TIMEOUT_MS', async () => {
      vi.useFakeTimers()
      try {
        mockRecognize.mockImplementation(
          () => new Promise(() => {}), // never resolves
        )

        const dummyBlob = new Blob(['image-content'], { type: 'image/jpeg' })
        const assertion = expect(extractUrl(dummyBlob)).rejects.toThrow(
          `OCR extraction timed out after ${OCR_TIMEOUT_MS / 1000}s`,
        )

        await vi.advanceTimersByTimeAsync(OCR_TIMEOUT_MS + 100)

        await assertion
      } finally {
        vi.useRealTimers()
      }
    })

    it('does not deadlock subsequent extractUrl calls after a timeout', async () => {
      vi.useFakeTimers()
      try {
        // First call hangs and times out
        mockRecognize.mockImplementationOnce(() => new Promise(() => {}))

        const dummyBlob1 = new Blob(['image-content-1'], { type: 'image/jpeg' })
        const timeoutAssertion = expect(extractUrl(dummyBlob1)).rejects.toThrow(
          `OCR extraction timed out after ${OCR_TIMEOUT_MS / 1000}s`,
        )

        await vi.advanceTimersByTimeAsync(OCR_TIMEOUT_MS + 100)
        await timeoutAssertion

        // Second call should succeed cleanly without hanging on ocrInferenceLock
        mockRecognize.mockResolvedValueOnce({
          text: 'Visit https://recovered.example.com',
        })
        const dummyBlob2 = new Blob(['image-content-2'], { type: 'image/jpeg' })
        const resultPromise = extractUrl(dummyBlob2)
        await vi.advanceTimersByTimeAsync(10)
        const result = await resultPromise

        expect(result.url).toBe('https://recovered.example.com')
      } finally {
        vi.useRealTimers()
      }
    })

    it('recovers cleanly when an earlier queued extractUrl times out and resets the engine', async () => {
      vi.useFakeTimers()
      try {
        await preloadPaddleOcr()

        // First call hangs and times out
        mockRecognize.mockImplementationOnce(() => new Promise(() => {}))
        // Second call should succeed on a fresh instance
        mockRecognize.mockResolvedValueOnce({
          text: 'Visit https://fresh-instance.example.com',
        })

        const dummyBlob1 = new Blob(['img1'], { type: 'image/jpeg' })
        const dummyBlob2 = new Blob(['img2'], { type: 'image/jpeg' })

        const p1 = extractUrl(dummyBlob1)
        const p2 = extractUrl(dummyBlob2)

        const timeoutAssertion = expect(p1).rejects.toThrow(
          `OCR extraction timed out after ${OCR_TIMEOUT_MS / 1000}s`,
        )

        await vi.advanceTimersByTimeAsync(OCR_TIMEOUT_MS + 100)
        await timeoutAssertion

        const res2 = await p2
        expect(res2.url).toBe('https://fresh-instance.example.com')
      } finally {
        vi.useRealTimers()
      }
    })

    it('maintains strict sequential queue order for subsequent requests when an earlier request times out', async () => {
      vi.useFakeTimers()
      try {
        await preloadPaddleOcr()

        const executionOrder: string[] = []

        // First call hangs and times out
        mockRecognize.mockImplementationOnce(() => new Promise(() => {}))

        let resolveSecond!: () => void
        mockRecognize.mockImplementationOnce(
          () =>
            new Promise((resolve) => {
              resolveSecond = () => {
                executionOrder.push('second-done')
                resolve({ text: 'https://second.example.com' })
              }
            }),
        )

        mockRecognize.mockImplementationOnce(async () => {
          executionOrder.push('third-done')
          return { text: 'https://third.example.com' }
        })

        const p1 = extractUrl(new Blob(['1'], { type: 'image/jpeg' }))
        const p2 = extractUrl(new Blob(['2'], { type: 'image/jpeg' }))

        const timeoutAssertion = expect(p1).rejects.toThrow(
          'OCR extraction timed out',
        )

        // Advance timers to trigger p1 timeout
        await vi.advanceTimersByTimeAsync(OCR_TIMEOUT_MS + 100)
        await timeoutAssertion

        // Third request is enqueued while p2 is running on the new instance
        const p3 = extractUrl(new Blob(['3'], { type: 'image/jpeg' }))

        // At this point p2 is still in progress, so p3 must NOT have finished
        expect(executionOrder).toEqual([])

        resolveSecond()
        await vi.advanceTimersByTimeAsync(10)
        const [res2, res3] = await Promise.all([p2, p3])

        expect(executionOrder).toEqual(['second-done', 'third-done'])
        expect(res2.url).toBe('https://second.example.com')
        expect(res3.url).toBe('https://third.example.com')
      } finally {
        vi.useRealTimers()
      }
    })

    it('exposes preload method on paddleOcrEngine that initializes the service', async () => {
      expect(typeof paddleOcrEngine.preload).toBe('function')
      await paddleOcrEngine.preload?.()
      expect(mockInitialize).toHaveBeenCalled()
    })

    it('queues concurrent extractUrl recognitions sequentially', async () => {
      await preloadPaddleOcr()

      const executionOrder: string[] = []
      let resolveFirst!: () => void
      const firstRecognizeStarted = new Promise<void>((ready) => {
        mockRecognize.mockImplementationOnce(
          () =>
            new Promise((resolve) => {
              resolveFirst = () => {
                executionOrder.push('first-done')
                resolve({ text: 'https://first.example.com' })
              }
              ready()
            }),
        )
      })

      mockRecognize.mockImplementationOnce(async () => {
        executionOrder.push('second-done')
        return { text: 'https://second.example.com' }
      })

      const dummyBlob1 = new Blob(['img1'], { type: 'image/jpeg' })
      const dummyBlob2 = new Blob(['img2'], { type: 'image/jpeg' })

      const p1 = extractUrl(dummyBlob1)
      await firstRecognizeStarted
      const p2 = extractUrl(dummyBlob2)

      // First has not resolved yet, so second should not have executed
      expect(executionOrder).toEqual([])

      resolveFirst()
      const [res1, res2] = await Promise.all([p1, p2])

      expect(executionOrder).toEqual(['first-done', 'second-done'])
      expect(res1.url).toBe('https://first.example.com')
      expect(res2.url).toBe('https://second.example.com')
    })

    it('returns explicit error when model initialization resolves to null', async () => {
      let resolveInit!: () => void
      const initStarted = new Promise<void>((ready) => {
        mockInitialize.mockImplementationOnce(
          () =>
            new Promise<void>((resolve) => {
              resolveInit = resolve
              ready()
            }),
        )
      })

      const extractPromise = extractUrl(
        new Blob(['test'], { type: 'image/jpeg' }),
      )
      await initStarted

      // Reset engine while initialization is in flight so activeInitToken is invalidated
      const resetP = resetPaddleOcrEngine()
      resolveInit()
      await resetP

      const result = await extractPromise
      expect(result.url).toBeNull()
      expect(result.error).toBe(
        'OCR model unavailable or loading was cancelled',
      )
    })

    it('defers destroy until in-flight recognize promise settles upon inference timeout', async () => {
      vi.useFakeTimers()
      try {
        await preloadPaddleOcr()

        let resolveHangingRecognize!: () => void
        mockRecognize.mockImplementationOnce(
          () =>
            new Promise((resolve) => {
              resolveHangingRecognize = () => resolve({ text: 'late' })
            }),
        )

        const dummyBlob = new Blob(['hanging'], { type: 'image/jpeg' })
        const p = extractUrl(dummyBlob)

        const timeoutAssertion = expect(p).rejects.toThrow(
          `OCR extraction timed out after ${OCR_TIMEOUT_MS / 1000}s`,
        )

        // Advance past timeout
        await vi.advanceTimersByTimeAsync(OCR_TIMEOUT_MS + 100)
        await timeoutAssertion

        // mockDestroy should NOT have been called while the in-flight promise is still pending
        expect(mockDestroy).not.toHaveBeenCalled()

        // Now resolve the hanging inference
        resolveHangingRecognize()
        await vi.advanceTimersByTimeAsync(10)

        // Now that in-flight execution settled, destroy was safely called
        expect(mockDestroy).toHaveBeenCalledTimes(1)
      } finally {
        vi.useRealTimers()
      }
    })
  })
})
