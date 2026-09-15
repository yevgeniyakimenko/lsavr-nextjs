import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// Track Html5Qrcode mock instances and calls
const mockScanFile = vi.fn()
const mockClear = vi.fn()
const mockHtml5QrcodeConstructor = vi.fn()

vi.mock('html5-qrcode', () => {
  return {
    Html5Qrcode: class MockHtml5Qrcode {
      constructor(elementId: string, config: unknown) {
        mockHtml5QrcodeConstructor(elementId, config)
      }
      scanFile(file: File, showImage?: boolean) {
        return mockScanFile(file, showImage)
      }
      clear() {
        return mockClear()
      }
    },
  }
})

// Lightweight DOM mock for Node.js environment
interface MockStyle {
  position?: string
  top?: string
  left?: string
  width?: string
  height?: string
  overflow?: string
  opacity?: string
  pointerEvents?: string
  zIndex?: string
  [key: string]: string | undefined
}

class MockElement {
  id = ''
  attributes = new Map<string, string>()
  style: MockStyle = {}
  children: MockElement[] = []

  setAttribute(name: string, value: string) {
    this.attributes.set(name, value)
  }

  getAttribute(name: string): string | null {
    return this.attributes.get(name) ?? null
  }

  appendChild<T extends MockElement>(child: T): T {
    this.children.push(child)
    return child
  }

  replaceChildren(...nodes: MockElement[]) {
    this.children = [...nodes]
  }
}

function createMockDocument() {
  const body = new MockElement()
  body.id = 'body'

  return {
    body,
    createElement(_tagName: string) {
      return new MockElement()
    },
    getElementById(id: string) {
      if (id === 'qr-reader-file-offscreen') {
        return body.children.find((child) => child.id === id) ?? null
      }
      return null
    },
  }
}

function createDetectorClass(
  detectFn: ReturnType<typeof vi.fn>,
  onConstruct?: () => void,
) {
  return class MockBarcodeDetector {
    constructor() {
      onConstruct?.()
    }
    detect = detectFn
  }
}

describe('barcodeScanner: decodeBarcodeFromImage', () => {
  const originalWindow = globalThis.window
  const originalDocument = globalThis.document
  const originalCreateImageBitmap = globalThis.createImageBitmap

  let mockDocument: ReturnType<typeof createMockDocument>
  let mockBitmapClose: ReturnType<typeof vi.fn>
  let mockBitmap: {
    close: ReturnType<typeof vi.fn>
    width: number
    height: number
  }
  let mockCreateImageBitmap: ReturnType<typeof vi.fn>

  beforeEach(() => {
    vi.clearAllMocks()
    vi.resetModules()

    mockDocument = createMockDocument()
    mockBitmapClose = vi.fn()
    mockBitmap = {
      close: mockBitmapClose,
      width: 200,
      height: 200,
    }
    mockCreateImageBitmap = vi.fn().mockResolvedValue(mockBitmap)

    // Set up default browser-like globals
    globalThis.document = mockDocument as unknown as Document
    globalThis.createImageBitmap =
      mockCreateImageBitmap as unknown as typeof createImageBitmap
  })

  afterEach(() => {
    vi.useRealTimers()
    globalThis.window = originalWindow
    globalThis.document = originalDocument
    globalThis.createImageBitmap = originalCreateImageBitmap
  })

  describe('SSR Execution', () => {
    it('returns null when window is undefined without throwing', async () => {
      // @ts-expect-error simulating SSR node environment
      delete globalThis.window

      const { decodeBarcodeFromImage } = await import('./barcodeScanner')
      const blob = new Blob(['sample-data'], { type: 'image/png' })
      const result = await decodeBarcodeFromImage(blob)

      expect(result).toBeNull()
      expect(mockHtml5QrcodeConstructor).not.toHaveBeenCalled()
      expect(mockScanFile).not.toHaveBeenCalled()
      expect(mockCreateImageBitmap).not.toHaveBeenCalled()
    })

    it('returns null for File input during SSR', async () => {
      // @ts-expect-error simulating SSR node environment
      delete globalThis.window

      const { decodeBarcodeFromImage } = await import('./barcodeScanner')
      const file = new File(['sample-data'], 'test.png', { type: 'image/png' })
      const result = await decodeBarcodeFromImage(file)

      expect(result).toBeNull()
      expect(mockHtml5QrcodeConstructor).not.toHaveBeenCalled()
    })
  })

  describe('Native BarcodeDetector', () => {
    it('successfully returns detected barcode string', async () => {
      const mockDetect = vi.fn().mockResolvedValue([
        {
          rawValue: 'https://example.com/item/42',
          format: 'qr_code',
        },
      ])
      const mockCtorSpy = vi.fn()
      const MockDetector = createDetectorClass(mockDetect, mockCtorSpy)

      globalThis.window = {
        BarcodeDetector: MockDetector,
      } as unknown as Window & typeof globalThis

      const { decodeBarcodeFromImage } = await import('./barcodeScanner')
      const blob = new Blob(['fake-qr'], { type: 'image/png' })
      const result = await decodeBarcodeFromImage(blob)

      expect(result).toBe('https://example.com/item/42')
      expect(mockCtorSpy).toHaveBeenCalledTimes(1)
      expect(mockCreateImageBitmap).toHaveBeenCalledWith(blob, {
        imageOrientation: 'from-image',
      })
      expect(mockDetect).toHaveBeenCalledWith(mockBitmap)
      expect(mockBitmapClose).toHaveBeenCalledTimes(1)
      expect(mockHtml5QrcodeConstructor).not.toHaveBeenCalled()
      expect(mockScanFile).not.toHaveBeenCalled()
    })

    it('trims whitespace from detected barcode string', async () => {
      const mockDetect = vi.fn().mockResolvedValue([
        {
          rawValue: '   https://example.com/trimmed   \n',
          format: 'qr_code',
        },
      ])

      globalThis.window = {
        BarcodeDetector: createDetectorClass(mockDetect),
      } as unknown as Window & typeof globalThis

      const { decodeBarcodeFromImage } = await import('./barcodeScanner')
      const result = await decodeBarcodeFromImage(new Blob(['data']))

      expect(result).toBe('https://example.com/trimmed')
      expect(mockBitmapClose).toHaveBeenCalledTimes(1)
    })

    it('falls back to createImageBitmap without options if orientation option fails', async () => {
      mockCreateImageBitmap
        .mockRejectedValueOnce(new Error('imageOrientation unsupported'))
        .mockResolvedValueOnce(mockBitmap)

      const mockDetect = vi
        .fn()
        .mockResolvedValue([
          { rawValue: 'barcode-content', format: 'code_128' },
        ])

      globalThis.window = {
        BarcodeDetector: createDetectorClass(mockDetect),
      } as unknown as Window & typeof globalThis

      const { decodeBarcodeFromImage } = await import('./barcodeScanner')
      const blob = new Blob(['data'], { type: 'image/png' })
      const result = await decodeBarcodeFromImage(blob)

      expect(result).toBe('barcode-content')
      expect(mockCreateImageBitmap).toHaveBeenCalledTimes(2)
      expect(mockCreateImageBitmap).toHaveBeenNthCalledWith(1, blob, {
        imageOrientation: 'from-image',
      })
      expect(mockCreateImageBitmap).toHaveBeenNthCalledWith(2, blob)
      expect(mockBitmapClose).toHaveBeenCalledTimes(1)
    })

    describe('URL Prioritization', () => {
      it('prioritizes URLs if multiple barcodes are returned ([12345, https://example.com] -> https://example.com)', async () => {
        const mockDetect = vi.fn().mockResolvedValue([
          { rawValue: '12345', format: 'code_128' },
          { rawValue: 'https://example.com', format: 'qr_code' },
        ])

        globalThis.window = {
          BarcodeDetector: createDetectorClass(mockDetect),
        } as unknown as Window & typeof globalThis

        const { decodeBarcodeFromImage } = await import('./barcodeScanner')
        const result = await decodeBarcodeFromImage(new Blob(['data']))

        expect(result).toBe('https://example.com')
        expect(mockBitmapClose).toHaveBeenCalledTimes(1)
      })

      it('prioritizes http:// prefix over non-URL barcodes', async () => {
        const mockDetect = vi.fn().mockResolvedValue([
          { rawValue: 'PLAIN_CODE', format: 'code_39' },
          { rawValue: 'http://my-site.org/info', format: 'qr_code' },
        ])

        globalThis.window = {
          BarcodeDetector: createDetectorClass(mockDetect),
        } as unknown as Window & typeof globalThis

        const { decodeBarcodeFromImage } = await import('./barcodeScanner')
        const resHttp = await decodeBarcodeFromImage(new Blob(['data']))
        expect(resHttp).toBe('http://my-site.org/info')
      })

      it('prioritizes www. prefix over non-URL barcodes', async () => {
        const mockDetect = vi.fn().mockResolvedValue([
          { rawValue: 'SERIAL_999', format: 'code_128' },
          { rawValue: 'www.test-link.com/download', format: 'qr_code' },
        ])

        globalThis.window = {
          BarcodeDetector: createDetectorClass(mockDetect),
        } as unknown as Window & typeof globalThis

        const { decodeBarcodeFromImage } = await import('./barcodeScanner')
        const resWww = await decodeBarcodeFromImage(new Blob(['data']))
        expect(resWww).toBe('www.test-link.com/download')
      })

      it('prioritizes ftp:// prefix over non-URL barcodes', async () => {
        const mockDetect = vi.fn().mockResolvedValue([
          { rawValue: 'SKU_123', format: 'ean_13' },
          { rawValue: 'ftp://archive.org/file.iso', format: 'qr_code' },
        ])

        globalThis.window = {
          BarcodeDetector: createDetectorClass(mockDetect),
        } as unknown as Window & typeof globalThis

        const { decodeBarcodeFromImage } = await import('./barcodeScanner')
        const resFtp = await decodeBarcodeFromImage(new Blob(['data']))
        expect(resFtp).toBe('ftp://archive.org/file.iso')
      })

      it('returns first barcode when multiple barcodes are detected but none are URLs', async () => {
        const mockDetect = vi.fn().mockResolvedValue([
          { rawValue: 'CODE_FIRST', format: 'code_128' },
          { rawValue: 'CODE_SECOND', format: 'code_39' },
        ])

        globalThis.window = {
          BarcodeDetector: createDetectorClass(mockDetect),
        } as unknown as Window & typeof globalThis

        const { decodeBarcodeFromImage } = await import('./barcodeScanner')
        const result = await decodeBarcodeFromImage(new Blob(['data']))

        expect(result).toBe('CODE_FIRST')
      })

      it('filters out empty or whitespace-only barcodes when prioritizing', async () => {
        const mockDetect = vi.fn().mockResolvedValue([
          { rawValue: '', format: 'qr_code' },
          { rawValue: '   ', format: 'qr_code' },
          { rawValue: 'https://actual-content.com', format: 'qr_code' },
        ])

        globalThis.window = {
          BarcodeDetector: createDetectorClass(mockDetect),
        } as unknown as Window & typeof globalThis

        const { decodeBarcodeFromImage } = await import('./barcodeScanner')
        const result = await decodeBarcodeFromImage(new Blob(['data']))

        expect(result).toBe('https://actual-content.com')
      })
    })

    describe('Resource Management and Short-Circuiting', () => {
      it('calls bitmap.close() even if detector.detect() throws', async () => {
        const mockDetect = vi
          .fn()
          .mockRejectedValue(new Error('Hardware acceleration failure'))

        globalThis.window = {
          BarcodeDetector: createDetectorClass(mockDetect),
        } as unknown as Window & typeof globalThis

        // When native detect throws, it falls back to Html5Qrcode
        mockScanFile.mockResolvedValueOnce('fallback-after-native-error')

        const { decodeBarcodeFromImage } = await import('./barcodeScanner')
        const result = await decodeBarcodeFromImage(new Blob(['data']))

        expect(mockBitmapClose).toHaveBeenCalledTimes(1)
        expect(result).toBe('fallback-after-native-error')
      })

      it('short-circuits with null when native detector finds 0 barcodes without invoking Html5Qrcode', async () => {
        const mockDetect = vi.fn().mockResolvedValue([])

        globalThis.window = {
          BarcodeDetector: createDetectorClass(mockDetect),
        } as unknown as Window & typeof globalThis

        const { decodeBarcodeFromImage } = await import('./barcodeScanner')
        const result = await decodeBarcodeFromImage(new Blob(['data']))

        expect(result).toBeNull()
        expect(mockBitmapClose).toHaveBeenCalledTimes(1)
        expect(mockHtml5QrcodeConstructor).not.toHaveBeenCalled()
        expect(mockScanFile).not.toHaveBeenCalled()
      })

      it('short-circuits with null when barcodes contain only whitespace', async () => {
        const mockDetect = vi.fn().mockResolvedValue([
          { rawValue: '   ', format: 'qr_code' },
          { rawValue: '', format: 'qr_code' },
        ])

        globalThis.window = {
          BarcodeDetector: createDetectorClass(mockDetect),
        } as unknown as Window & typeof globalThis

        const { decodeBarcodeFromImage } = await import('./barcodeScanner')
        const result = await decodeBarcodeFromImage(new Blob(['data']))

        expect(result).toBeNull()
        expect(mockBitmapClose).toHaveBeenCalledTimes(1)
        expect(mockHtml5QrcodeConstructor).not.toHaveBeenCalled()
        expect(mockScanFile).not.toHaveBeenCalled()
      })
    })
  })

  describe('Fallback to Html5Qrcode', () => {
    describe('Invocation triggers', () => {
      it('is invoked when window.BarcodeDetector is absent', async () => {
        globalThis.window = {} as unknown as Window & typeof globalThis
        mockScanFile.mockResolvedValueOnce('https://fallback-url.com')

        const { decodeBarcodeFromImage } = await import('./barcodeScanner')
        const result = await decodeBarcodeFromImage(new Blob(['data']))

        expect(result).toBe('https://fallback-url.com')
        expect(mockHtml5QrcodeConstructor).toHaveBeenCalledTimes(1)
        expect(mockScanFile).toHaveBeenCalledTimes(1)
      })

      it('is invoked when window.BarcodeDetector is not a function', async () => {
        globalThis.window = {
          BarcodeDetector: true,
        } as unknown as Window & typeof globalThis
        mockScanFile.mockResolvedValueOnce('https://fallback-url.com')

        const { decodeBarcodeFromImage } = await import('./barcodeScanner')
        const result = await decodeBarcodeFromImage(new Blob(['data']))

        expect(result).toBe('https://fallback-url.com')
        expect(mockHtml5QrcodeConstructor).toHaveBeenCalledTimes(1)
      })

      it('is invoked when new window.BarcodeDetector() throws an initialization error', async () => {
        class MockThrowingDetector {
          constructor() {
            throw new Error('Unsupported format initialization')
          }
        }

        globalThis.window = {
          BarcodeDetector: MockThrowingDetector,
        } as unknown as Window & typeof globalThis

        mockScanFile.mockResolvedValueOnce(
          'https://fallback-after-ctor-error.com',
        )

        const { decodeBarcodeFromImage } = await import('./barcodeScanner')
        const result = await decodeBarcodeFromImage(new Blob(['data']))

        expect(result).toBe('https://fallback-after-ctor-error.com')
        expect(mockHtml5QrcodeConstructor).toHaveBeenCalledTimes(1)
      })

      it('is invoked when detector.detect() throws during native detection', async () => {
        const mockDetect = vi.fn().mockRejectedValue(new Error('Scan aborted'))

        globalThis.window = {
          BarcodeDetector: createDetectorClass(mockDetect),
        } as unknown as Window & typeof globalThis

        mockScanFile.mockResolvedValueOnce(
          'https://fallback-after-detect-error.org',
        )

        const { decodeBarcodeFromImage } = await import('./barcodeScanner')
        const result = await decodeBarcodeFromImage(new Blob(['data']))

        expect(result).toBe('https://fallback-after-detect-error.org')
        expect(mockHtml5QrcodeConstructor).toHaveBeenCalledTimes(1)
      })
    })

    describe('Blob to File conversion', () => {
      beforeEach(() => {
        globalThis.window = {} as unknown as Window & typeof globalThis
      })

      it('converts image/jpeg Blob to File with snapshot.jpg name and image/jpeg type', async () => {
        mockScanFile.mockResolvedValueOnce('https://jpeg-result.com')

        const { decodeBarcodeFromImage } = await import('./barcodeScanner')
        const jpegBlob = new Blob(['jpeg-bytes'], { type: 'image/jpeg' })
        const result = await decodeBarcodeFromImage(jpegBlob)

        expect(result).toBe('https://jpeg-result.com')
        expect(mockScanFile).toHaveBeenCalledTimes(1)

        const fileArg = mockScanFile.mock.calls[0][0] as File
        expect(fileArg).toBeInstanceOf(File)
        expect(fileArg.name).toBe('snapshot.jpg')
        expect(fileArg.type).toBe('image/jpeg')
      })

      it('converts image/png Blob to File with snapshot.png name and image/png type', async () => {
        mockScanFile.mockResolvedValueOnce('https://png-result.com')

        const { decodeBarcodeFromImage } = await import('./barcodeScanner')
        const pngBlob = new Blob(['png-bytes'], { type: 'image/png' })
        const result = await decodeBarcodeFromImage(pngBlob)

        expect(result).toBe('https://png-result.com')
        expect(mockScanFile).toHaveBeenCalledTimes(1)

        const fileArg = mockScanFile.mock.calls[0][0] as File
        expect(fileArg).toBeInstanceOf(File)
        expect(fileArg.name).toBe('snapshot.png')
        expect(fileArg.type).toBe('image/png')
      })

      it('converts Blob without type to File with snapshot.png and fallback image/png type', async () => {
        mockScanFile.mockResolvedValueOnce('https://default-result.com')

        const { decodeBarcodeFromImage } = await import('./barcodeScanner')
        const noTypeBlob = new Blob(['untyped-bytes'], { type: '' })
        const result = await decodeBarcodeFromImage(noTypeBlob)

        expect(result).toBe('https://default-result.com')
        expect(mockScanFile).toHaveBeenCalledTimes(1)

        const fileArg = mockScanFile.mock.calls[0][0] as File
        expect(fileArg).toBeInstanceOf(File)
        expect(fileArg.name).toBe('snapshot.png')
        expect(fileArg.type).toBe('image/png')
      })

      it('passes File input directly through to scanFile without recreating it', async () => {
        mockScanFile.mockResolvedValueOnce('https://file-result.com')

        const { decodeBarcodeFromImage } = await import('./barcodeScanner')
        const originalFile = new File(['file-bytes'], 'custom-photo.webp', {
          type: 'image/webp',
        })
        const result = await decodeBarcodeFromImage(originalFile)

        expect(result).toBe('https://file-result.com')
        expect(mockScanFile).toHaveBeenCalledTimes(1)

        const fileArg = mockScanFile.mock.calls[0][0]
        expect(fileArg).toBe(originalFile)
      })
    })

    describe('DOM Container Setup and Cleanup', () => {
      beforeEach(() => {
        globalThis.window = {} as unknown as Window & typeof globalThis
      })

      it('creates offscreen container in document.body with correct attributes and styles', async () => {
        mockScanFile.mockResolvedValueOnce('https://dom-test.com')

        const { decodeBarcodeFromImage } = await import('./barcodeScanner')
        await decodeBarcodeFromImage(new Blob(['data']))

        const container = mockDocument.getElementById(
          'qr-reader-file-offscreen',
        )
        expect(container).not.toBeNull()
        expect(container?.getAttribute('aria-hidden')).toBe('true')
        expect(container?.style.position).toBe('fixed')
        expect(container?.style.top).toBe('-9999px')
        expect(container?.style.left).toBe('-9999px')
        expect(container?.style.width).toBe('2048px')
        expect(container?.style.height).toBe('2048px')
        expect(container?.style.overflow).toBe('hidden')
        expect(container?.style.opacity).toBe('0')
        expect(container?.style.pointerEvents).toBe('none')
        expect(container?.style.zIndex).toBe('-9999')

        expect(mockHtml5QrcodeConstructor).toHaveBeenCalledWith(
          'qr-reader-file-offscreen',
          {
            verbose: false,
            useBarCodeDetectorIfSupported: false,
          },
        )
      })

      it('cleans up DOM container children after successful completion', async () => {
        mockScanFile.mockImplementationOnce(async () => {
          // Simulate Html5Qrcode injecting internal elements (e.g. canvas, video, div)
          const container = mockDocument.getElementById(
            'qr-reader-file-offscreen',
          )
          const dummyCanvas = new MockElement()
          dummyCanvas.id = 'qr-canvas'
          container?.appendChild(dummyCanvas)
          expect(container?.children.length).toBe(1)
          return 'https://success-cleaned.com'
        })

        const { decodeBarcodeFromImage } = await import('./barcodeScanner')
        const result = await decodeBarcodeFromImage(new Blob(['data']))

        expect(result).toBe('https://success-cleaned.com')
        expect(mockClear).toHaveBeenCalledTimes(1)

        const container = mockDocument.getElementById(
          'qr-reader-file-offscreen',
        )
        expect(container?.children.length).toBe(0)
      })

      it('cleans up DOM container children and returns null when scanFile rejects', async () => {
        mockScanFile.mockImplementationOnce(async () => {
          const container = mockDocument.getElementById(
            'qr-reader-file-offscreen',
          )
          const dummyCanvas = new MockElement()
          container?.appendChild(dummyCanvas)
          throw new Error('No QR code found in image')
        })

        const { decodeBarcodeFromImage } = await import('./barcodeScanner')
        const result = await decodeBarcodeFromImage(new Blob(['data']))

        expect(result).toBeNull()
        expect(mockClear).toHaveBeenCalledTimes(1)

        const container = mockDocument.getElementById(
          'qr-reader-file-offscreen',
        )
        expect(container?.children.length).toBe(0)
      })

      it('suppresses errors if html5QrCode.clear() throws and still cleans up container', async () => {
        mockScanFile.mockResolvedValueOnce('https://resilient.com')
        mockClear.mockImplementationOnce(() => {
          throw new Error('Teardown clear error')
        })

        const { decodeBarcodeFromImage } = await import('./barcodeScanner')
        const result = await decodeBarcodeFromImage(new Blob(['data']))

        expect(result).toBe('https://resilient.com')
        expect(mockClear).toHaveBeenCalledTimes(1)

        const container = mockDocument.getElementById(
          'qr-reader-file-offscreen',
        )
        expect(container?.children.length).toBe(0)
      })

      it('reuses the shared Html5Qrcode instance on subsequent scans without reinstantiating', async () => {
        mockScanFile
          .mockResolvedValueOnce('https://first-scan.com')
          .mockResolvedValueOnce('https://second-scan.com')

        const { decodeBarcodeFromImage } = await import('./barcodeScanner')
        const res1 = await decodeBarcodeFromImage(new Blob(['first']))
        const res2 = await decodeBarcodeFromImage(new Blob(['second']))

        expect(res1).toBe('https://first-scan.com')
        expect(res2).toBe('https://second-scan.com')
        expect(mockHtml5QrcodeConstructor).toHaveBeenCalledTimes(1)
        expect(mockScanFile).toHaveBeenCalledTimes(2)
      })
    })
  })

  describe('Sequential Queue Orchestration', () => {
    beforeEach(() => {
      globalThis.window = {} as unknown as Window & typeof globalThis
    })

    it('verifies multiple rapid calls to decodeBarcodeFromImage run sequentially without race conditions', async () => {
      let call1Running = false
      let call2StartedWhileCall1Running = false
      const executionOrder: string[] = []

      // Deferred controls for Call 1
      let resolveCall1!: (val: string) => void
      const call1Promise = new Promise<string>((resolve) => {
        resolveCall1 = resolve
      })

      // Deferred controls for Call 2
      let resolveCall2!: (val: string) => void
      const call2Promise = new Promise<string>((resolve) => {
        resolveCall2 = resolve
      })

      mockScanFile
        .mockImplementationOnce(async () => {
          call1Running = true
          executionOrder.push('call1:start')
          const res = await call1Promise
          call1Running = false
          executionOrder.push('call1:end')
          return res
        })
        .mockImplementationOnce(async () => {
          if (call1Running) {
            call2StartedWhileCall1Running = true
          }
          executionOrder.push('call2:start')
          const res = await call2Promise
          executionOrder.push('call2:end')
          return res
        })

      const { decodeBarcodeFromImage } = await import('./barcodeScanner')

      try {
        // Dispatch both calls concurrently
        const promise1 = decodeBarcodeFromImage(new Blob(['blob1']))
        const promise2 = decodeBarcodeFromImage(new Blob(['blob2']))

        // Wait until Call 1 enters scanFile
        await vi.waitFor(() => {
          expect(executionOrder).toContain('call1:start')
        })

        // At this stage, Call 1 is running, Call 2 must NOT have started yet
        expect(mockScanFile).toHaveBeenCalledTimes(1)
        expect(call2StartedWhileCall1Running).toBe(false)
        expect(executionOrder).toEqual(['call1:start'])

        // Resolve Call 1
        resolveCall1('https://result-1.com')
        const result1 = await promise1
        expect(result1).toBe('https://result-1.com')

        // Wait until Call 2 starts
        await vi.waitFor(() => {
          expect(executionOrder).toContain('call2:start')
        })

        expect(mockScanFile).toHaveBeenCalledTimes(2)
        expect(call2StartedWhileCall1Running).toBe(false)
        expect(executionOrder).toEqual([
          'call1:start',
          'call1:end',
          'call2:start',
        ])

        // Resolve Call 2
        resolveCall2('https://result-2.com')
        const result2 = await promise2
        expect(result2).toBe('https://result-2.com')

        expect(executionOrder).toEqual([
          'call1:start',
          'call1:end',
          'call2:start',
          'call2:end',
        ])
      } finally {
        resolveCall1?.('cleanup-1')
        resolveCall2?.('cleanup-2')
      }
    })

    it('continues sequential queue execution even if preceding scan throws an error', async () => {
      let resolveCall2!: (val: string) => void
      const call2Promise = new Promise<string>((resolve) => {
        resolveCall2 = resolve
      })

      mockScanFile
        .mockRejectedValueOnce(new Error('Call 1 failed to decode'))
        .mockImplementationOnce(async () => {
          return await call2Promise
        })

      const { decodeBarcodeFromImage } = await import('./barcodeScanner')

      try {
        const promise1 = decodeBarcodeFromImage(new Blob(['blob1']))
        const promise2 = decodeBarcodeFromImage(new Blob(['blob2']))

        const result1 = await promise1
        expect(result1).toBeNull()

        resolveCall2('https://result-2-after-failure.com')
        const result2 = await promise2
        expect(result2).toBe('https://result-2-after-failure.com')

        expect(mockScanFile).toHaveBeenCalledTimes(2)
      } finally {
        resolveCall2?.('cleanup-2')
      }
    })

    it('enforces FIFO order across 3 rapid consecutive requests', async () => {
      const callLog: string[] = []

      mockScanFile
        .mockImplementationOnce(async () => {
          callLog.push('call-1')
          return 'https://order-1.com'
        })
        .mockImplementationOnce(async () => {
          callLog.push('call-2')
          return 'https://order-2.com'
        })
        .mockImplementationOnce(async () => {
          callLog.push('call-3')
          return 'https://order-3.com'
        })

      const { decodeBarcodeFromImage } = await import('./barcodeScanner')

      const [res1, res2, res3] = await Promise.all([
        decodeBarcodeFromImage(new Blob(['1'])),
        decodeBarcodeFromImage(new Blob(['2'])),
        decodeBarcodeFromImage(new Blob(['3'])),
      ])

      expect(res1).toBe('https://order-1.com')
      expect(res2).toBe('https://order-2.com')
      expect(res3).toBe('https://order-3.com')
      expect(callLog).toEqual(['call-1', 'call-2', 'call-3'])
    })

    it('times out safely after 10 seconds if scanFile hangs', async () => {
      vi.useFakeTimers()

      // Hanging scanFile promise
      mockScanFile.mockImplementationOnce(() => new Promise(() => {}))

      const { decodeBarcodeFromImage } = await import('./barcodeScanner')
      const scanPromise = decodeBarcodeFromImage(new Blob(['hang']))

      // Advance timers by 10s
      await vi.advanceTimersByTimeAsync(10000)

      const result = await scanPromise
      expect(result).toBeNull()
    })
  })
})
