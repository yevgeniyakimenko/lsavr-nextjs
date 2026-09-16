'use client'

import { Html5Qrcode, Html5QrcodeScannerState } from 'html5-qrcode'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import {
  RiAlertLine,
  RiCameraLine,
  RiCheckLine,
  RiImage2Line,
  RiLinksLine,
  RiLoader4Line,
  RiRefreshLine,
  RiUploadCloud2Line,
} from 'react-icons/ri'
import FormIconButton from '@/_components/LinkFormIconButton'
import { Label } from '@/_components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/_components/ui/radio-group'
import { preloadOcr } from '@/_lib/scanner/ocrStub'
import { type ScanResult, scanImagePipeline } from '@/_lib/scanner/pipeline'
import { cn } from '@/_lib/utils'
import ModalBackground from './ModalBackground'

type ScanState = 'idle' | 'analyzing' | 'success' | 'not_found'

export default function ModalScanQR({
  onScanSuccess,
  onClose,
  isLoading = false,
}: {
  onScanSuccess: (text: string) => void
  onClose: () => void
  isLoading?: boolean
}) {
  const [scanState, setScanState] = useState<ScanState>('idle')
  const [analyzingStatus, setAnalyzingStatus] =
    useState<string>('Reading link...')
  const [scanResult, setScanResult] = useState<ScanResult | null>(null)
  const [frozenPreviewUrl, setFrozenPreviewUrl] = useState<string | null>(null)
  const [isShutterFlashing, setIsShutterFlashing] = useState(false)
  const [isDraggingOver, setIsDraggingOver] = useState(false)
  const [isCameraLoading, setIsCameraLoading] = useState(true)

  const [cameraList, setCameraList] = useState<{ id: string; label: string }[]>(
    [],
  )
  const [cameraToUse, setCameraToUse] = useState<string | null>(null)
  const [cameraError, setCameraError] = useState<string | null>(null)

  const rawId = useId()
  const scannerContainerId = `qr-reader-${rawId.replace(/:/g, '')}`

  const isMountedRef = useRef(true)
  const scannerRef = useRef<Html5Qrcode | null>(null)
  const startPromiseRef = useRef<Promise<unknown> | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const objectUrlRef = useRef<string | null>(null)
  const scanIdRef = useRef(0)
  const scanStateRef = useRef(scanState)
  scanStateRef.current = scanState
  const isLoadingRef = useRef(isLoading)
  isLoadingRef.current = isLoading

  const stopScanner = useCallback(
    async (scanner: Html5Qrcode) => {
      try {
        if (startPromiseRef.current) {
          await startPromiseRef.current.catch(() => {})
        }
        if (
          scanner.getState() === Html5QrcodeScannerState.SCANNING ||
          scanner.getState() === Html5QrcodeScannerState.PAUSED
        ) {
          await scanner.stop()
        }
        const el = document.getElementById(scannerContainerId)
        if (el) {
          scanner.clear()
        }
      } catch (_e) {
        // Ignore transition errors during teardown
      }
    },
    [scannerContainerId],
  )

  const clearObjectUrl = useCallback(() => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current)
      objectUrlRef.current = null
    }
  }, [])

  // Pre-warm OCR in background on mount (respects saveData)
  useEffect(() => {
    preloadOcr().catch((err) => {
      console.warn('OCR pre-warming deferred or failed:', err)
    })
  }, [])

  // 1. Discover cameras
  useEffect(() => {
    isMountedRef.current = true
    let isCurrent = true

    async function initCameras() {
      try {
        setIsCameraLoading(true)
        const cameras = await Html5Qrcode.getCameras()
        if (!isCurrent) return

        if (!cameras?.length) {
          setCameraError(
            'No camera detected. You can still upload or paste an image below.',
          )
          setIsCameraLoading(false)
          return
        }

        setCameraList(cameras)
        const savedCameraId = window.localStorage.getItem('camera')
        const preferredCamera =
          cameras.find((c) => c.id === savedCameraId)?.id || cameras[0].id

        setCameraToUse(preferredCamera)
      } catch (error) {
        if (!isCurrent) return
        setCameraError(
          'Unable to access camera. You can still upload or paste an image below.',
        )
        setIsCameraLoading(false)
        console.error('Camera access error:', error)
      }
    }

    initCameras()

    return () => {
      isCurrent = false
      isMountedRef.current = false
      clearObjectUrl()
    }
  }, [clearObjectUrl])

  // 2. Start / stop camera stream
  useEffect(() => {
    if (!cameraToUse) return

    let isEffectActive = true
    setIsCameraLoading(true)

    const scanner = new Html5Qrcode(scannerContainerId, {
      verbose: false,
      useBarCodeDetectorIfSupported: true,
    })
    scannerRef.current = scanner

    const startScanner = async () => {
      try {
        const promise = scanner.start(
          cameraToUse,
          {
            fps: 10,
            qrbox: (viewfinderWidth: number, viewfinderHeight: number) => {
              const minEdgePercentage = 0.7
              const minEdgeSize = Math.min(viewfinderWidth, viewfinderHeight)
              const qrboxSize = Math.floor(minEdgeSize * minEdgePercentage)
              return { width: qrboxSize, height: qrboxSize }
            },
            aspectRatio: 1.0,
          },
          () => {
            // Snap workflow: continuous decoding is no-op
          },
          () => {
            // Frame parse error - ignore
          },
        )

        startPromiseRef.current = promise
        await promise
        startPromiseRef.current = null

        if (!isEffectActive || !isMountedRef.current) {
          await stopScanner(scanner)
        } else {
          setCameraError(null)
          setIsCameraLoading(false)
        }
      } catch (error) {
        startPromiseRef.current = null
        if (isMountedRef.current && isEffectActive) {
          setCameraError(
            'Failed to start camera feed. You can still upload or paste an image.',
          )
          setIsCameraLoading(false)
          console.error('Scanner start error:', error)
        }
      }
    }

    startScanner()

    return () => {
      isEffectActive = false
      stopScanner(scanner)
    }
  }, [cameraToUse, scannerContainerId, stopScanner])

  // Process an image (from frame capture, file upload, or clipboard paste)
  const processImage = useCallback(
    async (image: Blob | File, previewUrl: string) => {
      const currentScanId = ++scanIdRef.current
      setFrozenPreviewUrl(previewUrl)
      setScanState('analyzing')
      setAnalyzingStatus('Reading link...')
      setScanResult(null)

      if (scannerRef.current?.getState() === Html5QrcodeScannerState.SCANNING) {
        scannerRef.current.pause(true)
      }

      try {
        const result = await scanImagePipeline(image, {
          onStatusUpdate: (status) => {
            if (isMountedRef.current && scanIdRef.current === currentScanId) {
              setAnalyzingStatus(status)
            }
          },
        })
        if (!isMountedRef.current || scanIdRef.current !== currentScanId) return

        if (result.success && result.url) {
          setScanResult(result)
          setScanState('success')
        } else {
          setScanResult(result)
          setScanState('not_found')
        }
      } catch (err) {
        if (!isMountedRef.current || scanIdRef.current !== currentScanId) return
        setScanResult({
          success: false,
          error:
            err instanceof Error ? err.message : 'Unknown image scan error',
        })
        setScanState('not_found')
      }
    },
    [],
  )

  // Capture frame from active camera video stream
  const captureFrame = useCallback(async (): Promise<{
    blob: Blob
    previewUrl: string
  } | null> => {
    const container = document.getElementById(scannerContainerId)
    const video = container?.querySelector('video')
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) {
      return null
    }

    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) return null

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, 'image/jpeg', 0.92)
    })

    if (!blob) return null
    clearObjectUrl()
    const previewUrl = URL.createObjectURL(blob)
    objectUrlRef.current = previewUrl
    return { blob, previewUrl }
  }, [clearObjectUrl, scannerContainerId])

  // Handle Shutter Tap
  const handleSnap = useCallback(async () => {
    if (scanState !== 'idle' || isCameraLoading || cameraError) return

    // Trigger visual shutter flash
    setIsShutterFlashing(true)
    setTimeout(() => {
      if (isMountedRef.current) {
        setIsShutterFlashing(false)
      }
    }, 150)

    const frame = await captureFrame()
    if (!frame) {
      setCameraError('Unable to capture camera frame. Please try again.')
      return
    }

    await processImage(frame.blob, frame.previewUrl)
  }, [scanState, isCameraLoading, cameraError, captureFrame, processImage])

  // Handle Image File (Upload or Paste)
  const handleImageFile = useCallback(
    (file: File) => {
      clearObjectUrl()
      const previewUrl = URL.createObjectURL(file)
      objectUrlRef.current = previewUrl
      processImage(file, previewUrl)
    },
    [clearObjectUrl, processImage],
  )

  // Reset to live viewfinder
  const handleRetake = useCallback(() => {
    scanIdRef.current++
    clearObjectUrl()
    setFrozenPreviewUrl(null)
    setScanResult(null)
    setScanState('idle')
    if (scannerRef.current?.getState() === Html5QrcodeScannerState.PAUSED) {
      scannerRef.current.resume()
    }
  }, [clearObjectUrl])

  // Clipboard paste listener
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      if (scanStateRef.current === 'analyzing' || isLoadingRef.current) return
      const target = e.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return
      }

      if (!e.clipboardData) return
      const items = Array.from(e.clipboardData.items)
      const imageItem = items.find((item) => item.type.startsWith('image/'))
      if (imageItem) {
        const file = imageItem.getAsFile()
        if (file) {
          e.preventDefault()
          handleImageFile(file)
        }
      }
    }

    window.addEventListener('paste', handlePaste)
    return () => {
      window.removeEventListener('paste', handlePaste)
    }
  }, [handleImageFile])

  // Drag and Drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (!isDraggingOver) setIsDraggingOver(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.currentTarget.contains(e.relatedTarget as Node)) return
    setIsDraggingOver(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDraggingOver(false)
    if (scanState === 'analyzing' || isLoading) return

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0]
      if (file.type.startsWith('image/')) {
        handleImageFile(file)
      }
    }
  }

  return (
    <ModalBackground
      className="z-60"
      onClick={(e) => {
        e?.stopPropagation()
        onClose()
      }}
    >
      <div
        className={cn(
          'relative grow max-w-2xl rounded-xl px-4 sm:px-6 pt-8 pb-6',
          'bg-shark-50 dark:bg-shark-950',
          'shadow-xl dark:shadow-none border border-shark-200 dark:border-shark-800',
        )}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === 'Escape') return
          e.stopPropagation()
        }}
        role="dialog"
        aria-modal="true"
        aria-label="Scan link (camera / snap / upload)"
      >
        <div className="flex flex-col gap-y-4 items-center">
          {/* Status Header */}
          <div className="text-center px-4">
            <h2 className="text-base font-semibold text-shark-900 dark:text-shark-100">
              Scan link
            </h2>
            <p className="text-xs text-shark-500 dark:text-shark-400 mt-0.5">
              {scanState === 'analyzing'
                ? analyzingStatus
                : scanState === 'success'
                  ? 'Link detected successfully'
                  : scanState === 'not_found'
                    ? 'No link detected in image'
                    : cameraError
                      ? cameraError
                      : 'Frame the QR code or link and tap Snap'}
            </p>
          </div>

          {/* Viewfinder Container */}
          <section
            aria-label="Camera viewfinder and image drop target"
            className={cn(
              'relative w-full h-80 sm:h-90 max-w-md mx-auto flex justify-center items-center overflow-hidden rounded-xl',
              'border-2 bg-black transition-colors',
              scanState === 'success'
                ? 'border-sinbad-400 dark:border-sinbad-500'
                : scanState === 'not_found'
                  ? 'border-jaffa-400 dark:border-jaffa-500'
                  : 'border-shark-300 dark:border-shark-700',
            )}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            {/* Live html5-qrcode container (persisted in DOM to maintain stream lifecycle) */}
            <div
              id={scannerContainerId}
              className={cn(
                'w-full h-full flex justify-center items-center [&_video]:w-full [&_video]:h-full [&_video]:object-cover',
                scanState !== 'idle' && 'invisible pointer-events-none',
              )}
            />

            {/* Camera Loading Spinner */}
            {isCameraLoading && !cameraError && scanState === 'idle' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-shark-950 text-shark-300 gap-2 z-5">
                <RiLoader4Line
                  size={32}
                  className="animate-spin text-sinbad-400"
                />
                <span className="text-xs font-light">Starting camera...</span>
              </div>
            )}

            {/* Viewfinder Framing Corner Reticles (Idle state) */}
            {scanState === 'idle' && !cameraError && !isCameraLoading && (
              <div className="pointer-events-none absolute inset-6 sm:inset-8 flex flex-col justify-between z-5">
                <div className="flex justify-between">
                  <div className="w-6 h-6 border-t-2 border-l-2 border-white/80 rounded-tl-sm shadow-xs" />
                  <div className="w-6 h-6 border-t-2 border-r-2 border-white/80 rounded-tr-sm shadow-xs" />
                </div>
                <div className="flex justify-between">
                  <div className="w-6 h-6 border-b-2 border-l-2 border-white/80 rounded-bl-sm shadow-xs" />
                  <div className="w-6 h-6 border-b-2 border-r-2 border-white/80 rounded-br-sm shadow-xs" />
                </div>
              </div>
            )}

            {/* Frozen Frame Preview (Analyzing, Success, Not Found) */}
            {scanState !== 'idle' && frozenPreviewUrl && (
              // biome-ignore lint/performance/noImgElement: In-memory dynamic blob preview
              <img
                src={frozenPreviewUrl}
                alt="Captured frame"
                className="absolute inset-0 w-full h-full object-contain bg-black z-10"
              />
            )}

            {/* Visual Shutter Flash Effect */}
            <div
              className={cn(
                'pointer-events-none absolute inset-0 bg-white transition-opacity duration-150 z-30',
                isShutterFlashing ? 'opacity-70' : 'opacity-0',
              )}
            />

            {/* Drag & Drop Visual Overlay */}
            {isDraggingOver && (
              <div className="absolute inset-0 bg-sinbad-950/90 border-2 border-dashed border-sinbad-400 flex flex-col items-center justify-center text-white z-35 backdrop-blur-xs">
                <RiImage2Line
                  size={44}
                  className="animate-bounce mb-2 text-sinbad-300"
                />
                <p className="text-sm font-medium">Drop image here to scan</p>
              </div>
            )}

            {/* Camera Error Fallback View */}
            {cameraError && scanState === 'idle' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-shark-100 dark:bg-shark-900 z-10">
                <RiUploadCloud2Line
                  size={40}
                  className="text-shark-400 dark:text-shark-500 mb-2"
                />
                <p className="text-sm text-shark-600 dark:text-shark-300 max-w-xs mb-3">
                  Camera unavailable. You can upload an image or paste a
                  screenshot.
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-4 py-2 text-sm font-medium rounded-md bg-sinbad-500 hover:bg-sinbad-600 text-white shadow-xs cursor-pointer"
                >
                  Choose image file
                </button>
              </div>
            )}

            {/* Analyzing State Overlay */}
            {scanState === 'analyzing' && (
              <div className="absolute inset-0 bg-shark-950/80 backdrop-blur-xs flex flex-col items-center justify-center text-white p-6 z-20 text-center">
                <div className="relative flex items-center justify-center mb-3">
                  <div className="absolute w-12 h-12 rounded-full border-2 border-sinbad-400/30 animate-ping" />
                  <RiLoader4Line
                    size={38}
                    className="animate-spin text-sinbad-400"
                  />
                </div>
                <p className="text-sm font-semibold text-white">
                  {analyzingStatus}
                </p>
                <p className="text-xs text-shark-300 mt-1 font-light">
                  Analyzing QR code, barcode, or text
                </p>
                <button
                  type="button"
                  onClick={handleRetake}
                  className="cursor-pointer mt-4 px-3 py-1.5 text-xs text-shark-300 hover:text-white rounded border border-shark-700 bg-shark-900/60"
                >
                  Cancel
                </button>
              </div>
            )}

            {/* Success State Overlay */}
            {scanState === 'success' && scanResult?.url && (
              <div className="absolute inset-0 bg-shark-950/85 backdrop-blur-xs flex flex-col items-center justify-center text-white p-5 z-20 text-center">
                <div className="w-11 h-11 rounded-full bg-sinbad-500/20 border border-sinbad-400 text-sinbad-400 flex items-center justify-center mb-2.5 shadow-lg">
                  <RiCheckLine size={24} />
                </div>
                <div className="flex items-center gap-1.5 mb-2">
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-sinbad-900/80 border border-sinbad-600 text-sinbad-200 font-medium uppercase tracking-wider">
                    {scanResult.source === 'ocr' ? 'OCR Text' : 'QR / Barcode'}
                  </span>
                  {scanResult.source === 'ocr' && (
                    <span className="text-[11px] text-sinbad-300 font-light">
                      Detected link from text
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-shark-300 mb-1">
                  Detected Link:
                </p>
                <div className="w-full max-w-xs max-h-20 overflow-y-auto bg-shark-900/90 border border-shark-700 rounded-md p-2.5 mb-4 text-left">
                  <div className="flex items-start gap-x-2">
                    <RiLinksLine
                      size={15}
                      className="text-sinbad-400 shrink-0 mt-0.5"
                    />
                    <span className="text-sm font-mono text-shark-100 break-all select-all">
                      {scanResult.url}
                    </span>
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (scanResult?.url) {
                        onScanSuccess(scanResult.url)
                      }
                    }}
                    className={cn(
                      'flex items-center gap-x-2 px-5 py-2 text-sm font-medium text-white rounded-md transition-all cursor-pointer',
                      'bg-linear-to-b from-sinbad-400 from-50% to-sinbad-500 hover:from-sinbad-500 hover:to-sinbad-600',
                      'dark:from-sinbad-800 dark:from-50% dark:to-sinbad-900 dark:hover:from-sinbad-700 dark:hover:to-sinbad-800',
                      'shadow-md',
                    )}
                  >
                    Use this link
                  </button>
                  <button
                    type="button"
                    onClick={handleRetake}
                    className="flex items-center gap-x-1.5 px-4 py-1.5 text-sm font-medium text-white rounded-md bg-shark-700 hover:bg-shark-600 active:bg-shark-800 transition-colors cursor-pointer shadow-xs"
                  >
                    <RiRefreshLine size={13} />
                    Scan another
                  </button>
                </div>
              </div>
            )}

            {/* Not Found State Overlay */}
            {scanState === 'not_found' && (
              <div className="absolute inset-0 bg-shark-950/85 backdrop-blur-xs flex flex-col items-center justify-center text-white p-5 z-20 text-center">
                <div className="w-11 h-11 rounded-full bg-jaffa-500/20 border border-jaffa-400 text-jaffa-400 flex items-center justify-center mb-2.5 shadow-lg">
                  <RiAlertLine size={24} />
                </div>
                <h3 className="text-base font-semibold text-white mb-1">
                  No link found
                </h3>
                <div className="text-sm text-shark-300 max-w-xs mb-4 font-light">
                  {scanResult?.error ? (
                    <p>{scanResult.error}</p>
                  ) : scanResult?.rawText ? (
                    <>
                      <p>Text was detected, but no web link was found.</p>
                      <p className="mt-1.5 text-xs text-shark-400 font-mono truncate max-w-xs px-2 py-1 rounded bg-shark-900/60 border border-shark-800">
                        {scanResult.rawText.slice(0, 100)}
                      </p>
                    </>
                  ) : (
                    <>
                      <p>
                        Couldn't detect a QR code, barcode, or link in this
                        snapshot.
                      </p>
                      <p>Try adjusting lighting or holding closer.</p>
                    </>
                  )}
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleRetake}
                    className="flex items-center gap-x-1.5 px-4 py-1.5 text-sm font-medium text-white rounded-md bg-shark-700 hover:bg-shark-600 active:bg-shark-800 transition-colors cursor-pointer shadow-xs"
                  >
                    <RiRefreshLine size={14} />
                    Retake
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Controls Area */}
          <div className="flex flex-col items-center gap-y-3 w-full max-w-md">
            {/* Shutter Button (Active in Idle State) */}
            <div className="flex items-center justify-center py-1">
              <button
                type="button"
                onClick={handleSnap}
                disabled={
                  isCameraLoading ||
                  Boolean(cameraError) ||
                  scanState !== 'idle' ||
                  isLoading
                }
                aria-label="Capture still frame"
                title="Snap photo"
                className={cn(
                  'relative flex items-center justify-center rounded-full p-1 transition-all focus:outline-none',
                  'w-16 h-16 border-4 border-shark-300 dark:border-shark-600 shadow-md',
                  'bg-shark-100 dark:bg-shark-900 hover:border-sinbad-400 dark:hover:border-sinbad-400',
                  'active:scale-90 transition-transform cursor-pointer',
                  (isCameraLoading ||
                    cameraError ||
                    scanState !== 'idle' ||
                    isLoading) &&
                    'opacity-40 cursor-not-allowed hover:border-shark-300 active:scale-100',
                )}
              >
                <span className="w-11 h-11 rounded-full bg-white dark:bg-shark-100 flex items-center justify-center shadow-inner">
                  <RiCameraLine size={22} className="text-shark-900" />
                </span>
              </button>
            </div>

            <span className="text-[11px] text-shark-400 dark:text-shark-500">
              or
            </span>

            {/* Secondary Actions & Shortcuts */}
            <div className="flex flex-col items-center justify-center gap-x-4 gap-y-2 text-sm">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={scanState === 'analyzing' || isLoading}
                className={cn(
                  'flex items-center gap-x-1.5 px-3 py-1.5 rounded-md font-medium transition-colors cursor-pointer',
                  'border border-shark-300 dark:border-shark-700',
                  'bg-white dark:bg-shark-900 text-shark-700 dark:text-shark-200',
                  'hover:bg-shark-100 dark:hover:bg-shark-800 active:bg-shark-200 shadow-xs',
                  scanState === 'analyzing' && 'opacity-50 cursor-not-allowed',
                )}
              >
                <RiImage2Line size={15} />
                Select image
              </button>

              <span className="text-[11px] text-shark-400 dark:text-shark-500">
                you can also paste using{' '}
                <kbd className="font-sans px-1 py-0.5 rounded bg-shark-200 dark:bg-shark-800">
                  Ctrl+V
                </kbd>{' '}
                or drag and drop the image here
              </span>
            </div>

            {/* Hidden File Input */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) {
                  handleImageFile(file)
                  e.target.value = ''
                }
              }}
            />

            {/* Camera Switcher (Only shown if >1 cameras and idle) */}
            {cameraToUse && cameraList.length > 1 && scanState === 'idle' ? (
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1 border-t border-shark-200 dark:border-shark-800 w-full">
                <span className="text-[11px] text-shark-500 dark:text-shark-400">
                  Camera:
                </span>
                <RadioGroup
                  name="camera"
                  value={cameraToUse}
                  onValueChange={(value) => {
                    setCameraToUse(value)
                    window.localStorage.setItem('camera', value)
                  }}
                  className="flex flex-wrap gap-x-3 gap-y-1"
                >
                  {cameraList.map((camera) => (
                    <div
                      key={camera.id}
                      className="flex items-center space-x-1.5"
                    >
                      <RadioGroupItem value={camera.id} id={camera.id} />
                      <Label
                        htmlFor={camera.id}
                        className="text-xs font-light cursor-pointer text-shark-700 dark:text-shark-300"
                      >
                        {camera.label || `Camera ${camera.id.slice(0, 4)}`}
                      </Label>
                    </div>
                  ))}
                </RadioGroup>
              </div>
            ) : null}
          </div>
        </div>

        {/* Modal Close Button */}
        <div className="absolute top-4 right-4 flex gap-x-4">
          <FormIconButton
            icon="close"
            onClick={onClose}
            isLoading={isLoading}
          />
        </div>
      </div>
    </ModalBackground>
  )
}
