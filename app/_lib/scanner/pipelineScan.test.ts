import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as barcodeModule from '@/_lib/scanner/barcodeScanner'
import type { OcrProvider } from '@/_lib/scanner/ocrStub'
import { scanImagePipeline } from './pipeline'

vi.mock('@/_lib/scanner/barcodeScanner', () => ({
  decodeBarcodeFromImage: vi.fn(),
}))

describe('scanImagePipeline', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('fails gracefully when an invalid or empty image is provided', async () => {
    // @ts-expect-error testing invalid input
    const invalidResult = await scanImagePipeline(null)
    expect(invalidResult.success).toBe(false)
    expect(invalidResult.error).toContain('Invalid or empty image provided')

    const emptyBlob = new Blob([], { type: 'image/png' })
    const emptyResult = await scanImagePipeline(emptyBlob)
    expect(emptyResult.success).toBe(false)
  })

  it('Stage 1: returns barcode result and skips OCR when a valid QR/barcode is detected', async () => {
    vi.mocked(barcodeModule.decodeBarcodeFromImage).mockResolvedValueOnce(
      'https://example.com/qr-link',
    )

    const mockOcrProvider = vi.fn()
    const statuses: string[] = []
    const dummyBlob = new Blob(['image-bytes'], { type: 'image/jpeg' })

    const result = await scanImagePipeline(dummyBlob, {
      ocrProvider: mockOcrProvider,
      onStatusUpdate: (s) => statuses.push(s),
    })

    expect(result.success).toBe(true)
    expect(result.url).toBe('https://example.com/qr-link')
    expect(result.source).toBe('barcode')
    expect(mockOcrProvider).not.toHaveBeenCalled()
    expect(statuses).toContain('Scanning for barcode or QR code...')
  })

  it('Stage 2: falls back to OCR provider when no barcode is found', async () => {
    vi.mocked(barcodeModule.decodeBarcodeFromImage).mockResolvedValueOnce(null)

    const mockOcrProvider = vi.fn().mockResolvedValueOnce({
      url: 'https://github.com/facebook/react',
      rawText: 'React repository: https://github.com/facebook/react',
    })

    const statuses: string[] = []
    const dummyBlob = new Blob(['image-bytes'], { type: 'image/jpeg' })

    const result = await scanImagePipeline(dummyBlob, {
      ocrProvider: mockOcrProvider,
      onStatusUpdate: (s) => statuses.push(s),
    })

    expect(result.success).toBe(true)
    expect(result.url).toBe('https://github.com/facebook/react')
    expect(result.source).toBe('ocr')
    expect(mockOcrProvider).toHaveBeenCalledTimes(1)
    expect(statuses).toEqual([
      'Scanning for barcode or QR code...',
      'Preparing OCR...',
    ])
  })

  it('Stage 2: normalizes schemeless domains returned in OCR text', async () => {
    vi.mocked(barcodeModule.decodeBarcodeFromImage).mockResolvedValueOnce(null)

    const mockOcrProvider: OcrProvider = {
      extractUrl: vi.fn().mockResolvedValueOnce({
        url: null,
        rawText: 'Visit docs.example.com/start for setup',
      }),
    }

    const dummyBlob = new Blob(['image-bytes'], { type: 'image/jpeg' })
    const result = await scanImagePipeline(dummyBlob, {
      ocrProvider: mockOcrProvider,
    })

    expect(result.success).toBe(true)
    expect(result.url).toBe('https://docs.example.com/start')
    expect(result.source).toBe('ocr')
  })

  it('Stage 2: forwards onStatusUpdate callback to OCR engine', async () => {
    vi.mocked(barcodeModule.decodeBarcodeFromImage).mockResolvedValueOnce(null)

    const mockOcrProvider: OcrProvider = {
      extractUrl: vi
        .fn()
        .mockImplementation(
          async (_img, onStatusUpdate?: (s: string) => void) => {
            onStatusUpdate?.('Finishing model load...')
            onStatusUpdate?.('Analyzing text with OCR...')
            return { url: 'https://example.com' }
          },
        ),
    }

    const statuses: string[] = []
    const dummyBlob = new Blob(['image-bytes'], { type: 'image/jpeg' })

    await scanImagePipeline(dummyBlob, {
      ocrProvider: mockOcrProvider,
      onStatusUpdate: (s) => statuses.push(s),
    })

    expect(statuses).toContain('Finishing model load...')
    expect(statuses).toContain('Analyzing text with OCR...')
  })

  it('returns success=false when neither barcode nor OCR finds a link', async () => {
    vi.mocked(barcodeModule.decodeBarcodeFromImage).mockResolvedValueOnce(null)

    const mockOcrProvider = vi.fn().mockResolvedValueOnce({
      url: null,
      rawText: 'Just some text with no URLs anywhere',
    })

    const dummyBlob = new Blob(['image-bytes'], { type: 'image/jpeg' })
    const result = await scanImagePipeline(dummyBlob, {
      ocrProvider: mockOcrProvider,
    })

    expect(result.success).toBe(false)
    expect(result.rawText).toBe('Just some text with no URLs anywhere')
  })

  it('supports legacy positional arguments (image, provider, onStatusUpdate)', async () => {
    vi.mocked(barcodeModule.decodeBarcodeFromImage).mockResolvedValueOnce(null)

    const mockOcrProvider = vi.fn().mockResolvedValueOnce({
      url: 'https://legacy.example.com',
    })

    const statuses: string[] = []
    const dummyBlob = new Blob(['image-bytes'], { type: 'image/jpeg' })

    const result = await scanImagePipeline(dummyBlob, mockOcrProvider, (s) =>
      statuses.push(s),
    )

    expect(result.success).toBe(true)
    expect(result.url).toBe('https://legacy.example.com')
    expect(statuses).toContain('Scanning for barcode or QR code...')
    expect(statuses).toContain('Preparing OCR...')
  })

  it('falls back to legacyStatusCallback when ScanPipelineOptions omits onStatusUpdate', async () => {
    vi.mocked(barcodeModule.decodeBarcodeFromImage).mockResolvedValueOnce(null)

    const mockOcrProvider = vi.fn().mockResolvedValueOnce({
      url: 'https://example.com/status',
    })

    const statuses: string[] = []
    const dummyBlob = new Blob(['image-bytes'], { type: 'image/jpeg' })

    await scanImagePipeline(dummyBlob, { ocrProvider: mockOcrProvider }, (s) =>
      statuses.push(s),
    )

    expect(statuses).toContain('Scanning for barcode or QR code...')
    expect(statuses).toContain('Preparing OCR...')
  })

  it('surfaces ocrResult.error when OCR provider reports an error', async () => {
    vi.mocked(barcodeModule.decodeBarcodeFromImage).mockResolvedValueOnce(null)

    const mockOcrProvider = vi.fn().mockResolvedValueOnce({
      url: null,
      error: 'WebGPU device lost or out of memory',
    })

    const dummyBlob = new Blob(['image-bytes'], { type: 'image/jpeg' })
    const result = await scanImagePipeline(dummyBlob, {
      ocrProvider: mockOcrProvider,
    })

    expect(result.success).toBe(false)
    expect(result.error).toBe('WebGPU device lost or out of memory')
  })

  it('catches and surfaces error when OCR provider throws an unhandled exception', async () => {
    vi.mocked(barcodeModule.decodeBarcodeFromImage).mockResolvedValueOnce(null)

    const mockOcrProvider = vi
      .fn()
      .mockRejectedValueOnce(new Error('Failed to load ONNX model weights'))

    const dummyBlob = new Blob(['image-bytes'], { type: 'image/jpeg' })
    const result = await scanImagePipeline(dummyBlob, {
      ocrProvider: mockOcrProvider,
    })

    expect(result.success).toBe(false)
    expect(result.error).toBe('Failed to load ONNX model weights')
  })

  it('falls through to OCR when barcode is detected but contains a non-URL payload, succeeding if OCR finds link', async () => {
    vi.mocked(barcodeModule.decodeBarcodeFromImage).mockResolvedValueOnce(
      'UPC-1234567890',
    )

    const mockOcrProvider = vi.fn().mockResolvedValueOnce({
      url: 'https://example.com/from-ocr',
      rawText: 'Text on package: https://example.com/from-ocr',
    })

    const dummyBlob = new Blob(['image-bytes'], { type: 'image/jpeg' })
    const result = await scanImagePipeline(dummyBlob, {
      ocrProvider: mockOcrProvider,
    })

    expect(result.success).toBe(true)
    expect(result.url).toBe('https://example.com/from-ocr')
    expect(result.source).toBe('ocr')
    expect(mockOcrProvider).toHaveBeenCalledTimes(1)
  })

  it('preserves non-URL barcode in rawText when both barcode and OCR fail to produce a URL', async () => {
    vi.mocked(barcodeModule.decodeBarcodeFromImage).mockResolvedValueOnce(
      'UPC-9876543210',
    )

    const mockOcrProvider = vi.fn().mockResolvedValueOnce({
      url: null,
      rawText: null,
    })

    const dummyBlob = new Blob(['image-bytes'], { type: 'image/jpeg' })
    const result = await scanImagePipeline(dummyBlob, {
      ocrProvider: mockOcrProvider,
    })

    expect(result.success).toBe(false)
    expect(result.rawText).toBe('UPC-9876543210')
  })

  it('prioritizes detected OCR text over incidental non-URL barcode in rawText when no link is found', async () => {
    vi.mocked(barcodeModule.decodeBarcodeFromImage).mockResolvedValueOnce(
      'UPC-1122334455',
    )

    const mockOcrProvider = vi.fn().mockResolvedValueOnce({
      url: null,
      rawText: 'Nutrition Facts: Serving Size 1 bar, Calories 200',
    })

    const dummyBlob = new Blob(['image-bytes'], { type: 'image/jpeg' })
    const result = await scanImagePipeline(dummyBlob, {
      ocrProvider: mockOcrProvider,
    })

    expect(result.success).toBe(false)
    expect(result.rawText).toBe(
      'Nutrition Facts: Serving Size 1 bar, Calories 200',
    )
  })
})
