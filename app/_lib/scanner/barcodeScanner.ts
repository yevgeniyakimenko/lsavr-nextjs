import { Html5Qrcode } from 'html5-qrcode'

declare global {
  interface BarcodeDetectorOptions {
    formats?: string[]
  }

  interface DetectedBarcode {
    rawValue: string
    format: string
    boundingBox: DOMRectReadOnly
    cornerPoints: { x: number; y: number }[]
  }

  interface BarcodeDetector {
    detect(image: ImageBitmapSource): Promise<DetectedBarcode[]>
  }

  type BarcodeDetectorConstructor = {
    prototype: BarcodeDetector
    new (options?: BarcodeDetectorOptions): BarcodeDetector
    getSupportedFormats?: () => Promise<string[]>
  }

  interface Window {
    BarcodeDetector?: BarcodeDetectorConstructor
  }
}

const OFFSCREEN_CONTAINER_ID = 'qr-reader-file-offscreen'

let nativeDetectorPromise: Promise<BarcodeDetector | null> | null = null

function getNativeBarcodeDetectorConstructor(): BarcodeDetectorConstructor | null {
  if (
    typeof window !== 'undefined' &&
    typeof window.BarcodeDetector === 'function'
  ) {
    return window.BarcodeDetector
  }
  return null
}

async function getNativeDetector(): Promise<BarcodeDetector | null> {
  const Detector = getNativeBarcodeDetectorConstructor()
  if (!Detector) return null

  if (nativeDetectorPromise) {
    return nativeDetectorPromise
  }

  nativeDetectorPromise = (async () => {
    try {
      return new Detector()
    } catch (err) {
      console.warn('Native BarcodeDetector initialization failed:', err)
      nativeDetectorPromise = null
      return null
    }
  })()

  return nativeDetectorPromise
}

// Return string | null | undefined
// - string: barcode found
// - null: native detector executed successfully; no barcode found
// - undefined: native detector not supported or failed with error (proceed to fallback)
async function detectWithNativeBarcodeDetector(
  image: Blob | File,
): Promise<string | null | undefined> {
  const detector = await getNativeDetector()
  if (!detector) return undefined
  try {
    const bitmap = await createImageBitmap(image, {
      imageOrientation: 'from-image',
    }).catch(() => createImageBitmap(image))
    try {
      const barcodes = await detector.detect(bitmap)
      const validBarcodes = barcodes
        .map((b) => b.rawValue?.trim())
        .filter((val): val is string => Boolean(val))
      if (validBarcodes.length === 0) return null
      // Prioritize URL payloads if multiple codes are detected
      const urlBarcode = validBarcodes.find(
        (val) => /^(https?|ftp):\/\//i.test(val) || /^www\./i.test(val),
      )
      return urlBarcode ?? validBarcodes[0]
    } finally {
      bitmap.close()
    }
  } catch (err) {
    console.warn('Native BarcodeDetector error, falling back:', err)
    return undefined
  }
}

function getOrCreateOffscreenContainer(): HTMLElement | null {
  if (typeof document === 'undefined' || !document.body) return null

  let container = document.getElementById(OFFSCREEN_CONTAINER_ID)
  if (!container) {
    container = document.createElement('div')
    container.id = OFFSCREEN_CONTAINER_ID
    container.setAttribute('aria-hidden', 'true')
    container.style.position = 'fixed'
    container.style.top = '-9999px'
    container.style.left = '-9999px'
    // 2048px bounding box: ample resolution for dense codes without crashing mobile canvas memory
    container.style.width = '2048px'
    container.style.height = '2048px'
    container.style.overflow = 'hidden'
    container.style.opacity = '0'
    container.style.pointerEvents = 'none'
    container.style.zIndex = '-9999'
    document.body.appendChild(container)
  }
  return container
}

let sharedHtml5QrCode: Html5Qrcode | null = null

function getSharedHtml5Qrcode(): Html5Qrcode | null {
  const container = getOrCreateOffscreenContainer()
  if (!container) return null

  if (!sharedHtml5QrCode) {
    sharedHtml5QrCode = new Html5Qrcode(OFFSCREEN_CONTAINER_ID, {
      verbose: false,
      useBarCodeDetectorIfSupported: false,
    })
  }
  return sharedHtml5QrCode
}

async function detectWithHtml5Qrcode(file: File): Promise<string | null> {
  const html5QrCode = getSharedHtml5Qrcode()
  if (!html5QrCode) return null

  try {
    const decodedText = await html5QrCode.scanFile(file, false)
    return decodedText?.trim() || null
  } catch (_err) {
    return null
  } finally {
    try {
      html5QrCode.clear()
    } catch {
      // Ignore teardown error
    }
    // Guarantee no canvas elements remain in the DOM
    const container = document.getElementById(OFFSCREEN_CONTAINER_ID)
    if (container) {
      container.replaceChildren()
    }
  }
}

let fallbackScanLock: Promise<unknown> = Promise.resolve()

function detectWithHtml5QrcodeSequential(file: File): Promise<string | null> {
  const scanWithTimeout = () =>
    Promise.race([
      detectWithHtml5Qrcode(file),
      new Promise<null>((resolve) =>
        setTimeout(() => {
          console.warn('Html5Qrcode scanFile timed out after 10s')
          resolve(null)
        }, 10000),
      ),
    ])
  const currentScan = fallbackScanLock.catch(() => {}).then(scanWithTimeout)
  fallbackScanLock = currentScan.catch(() => {})
  return currentScan
}

export async function decodeBarcodeFromImage(
  image: Blob | File,
): Promise<string | null> {
  if (typeof window === 'undefined') {
    return null
  }
  // Stage 1: Try native BarcodeDetector if available
  const nativeResult = await detectWithNativeBarcodeDetector(image)
  if (nativeResult !== undefined) {
    return nativeResult // null means checked & not found; string means found
  }
  // Stage 2: Fallback to Html5Qrcode only when native detector is unavailable
  const extension = image.type?.includes('jpeg') ? 'jpg' : 'png'
  const file =
    image instanceof File
      ? image
      : new File([image], `snapshot.${extension}`, {
          type: image.type || 'image/png',
        })
  return detectWithHtml5QrcodeSequential(file)
}
