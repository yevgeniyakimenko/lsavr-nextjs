'use client'

import { Html5Qrcode, Html5QrcodeScannerState } from 'html5-qrcode'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import type { CameraDevice } from './types'

export function useCameraStream() {
  const [cameraList, setCameraList] = useState<CameraDevice[]>([])
  const [cameraToUse, setCameraToUse] = useState<string | null>(null)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [isCameraLoading, setIsCameraLoading] = useState(true)

  const rawId = useId()
  const scannerContainerId = `qr-reader-${rawId.replace(/:/g, '')}`

  const isMountedRef = useRef(true)
  const scannerRef = useRef<Html5Qrcode | null>(null)
  const startPromiseRef = useRef<Promise<unknown> | null>(null)
  const objectUrlRef = useRef<string | null>(null)

  const clearObjectUrl = useCallback(() => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current)
      objectUrlRef.current = null
    }
  }, [])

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
        let savedCameraId: string | null = null
        try {
          savedCameraId = window.localStorage.getItem('camera')
        } catch {
          // Storage can be unavailable (private mode, blocked site data).
        }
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
              const isSm =
                (typeof window !== 'undefined' && window.innerWidth >= 640) ||
                viewfinderWidth >= 400
              const edgeInset = isSm ? 32 : 24
              const maxAllowedInsetX = Math.max(
                12,
                Math.floor((viewfinderWidth - 50) / 2),
              )
              const maxAllowedInsetY = Math.max(
                12,
                Math.floor((viewfinderHeight - 50) / 2),
              )
              const insetX = Math.min(edgeInset, maxAllowedInsetX)
              const insetY = Math.min(edgeInset, maxAllowedInsetY)

              return {
                width: Math.max(50, viewfinderWidth - insetX * 2),
                height: Math.max(50, viewfinderHeight - insetY * 2),
              }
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

  const pauseCamera = useCallback(() => {
    if (scannerRef.current?.getState() === Html5QrcodeScannerState.SCANNING) {
      scannerRef.current.pause(true)
    }
  }, [])

  const resumeCamera = useCallback(() => {
    if (scannerRef.current?.getState() === Html5QrcodeScannerState.PAUSED) {
      scannerRef.current.resume()
    }
  }, [])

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

  const selectCamera = useCallback((cameraId: string) => {
    setCameraToUse(cameraId)
    try {
      window.localStorage.setItem('camera', cameraId)
    } catch {
      // Storage can be unavailable; the choice still applies for this session.
    }
  }, [])

  return {
    scannerContainerId,
    cameraList,
    cameraToUse,
    selectCamera,
    cameraError,
    setCameraError,
    isCameraLoading,
    pauseCamera,
    resumeCamera,
    captureFrame,
    clearObjectUrl,
  }
}
