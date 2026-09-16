'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { preloadOcr } from '@/_lib/scanner/ocrStub'
import { type ScanResult, scanImagePipeline } from '@/_lib/scanner/pipeline'
import type { ScanState } from './types'

export function useImageScan() {
  const [scanState, setScanState] = useState<ScanState>('idle')
  const [analyzingStatus, setAnalyzingStatus] =
    useState<string>('Reading link...')
  const [scanResult, setScanResult] = useState<ScanResult | null>(null)
  const [frozenPreviewUrl, setFrozenPreviewUrl] = useState<string | null>(null)
  const [isShutterFlashing, setIsShutterFlashing] = useState(false)

  const isMountedRef = useRef(true)
  const scanIdRef = useRef(0)
  const objectUrlRef = useRef<string | null>(null)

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

  // Clean up object URLs on unmount
  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
      clearObjectUrl()
    }
  }, [clearObjectUrl])

  const flashShutter = useCallback(() => {
    setIsShutterFlashing(true)
    setTimeout(() => {
      if (isMountedRef.current) {
        setIsShutterFlashing(false)
      }
    }, 150)
  }, [])

  // Process an image (from frame capture, file upload, or clipboard paste)
  const processImage = useCallback(
    async (image: Blob | File, previewUrl: string, onStart?: () => void) => {
      const currentScanId = ++scanIdRef.current
      setFrozenPreviewUrl(previewUrl)
      setScanState('analyzing')
      setAnalyzingStatus('Reading link...')
      setScanResult(null)

      onStart?.()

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

  // Handle Image File (Upload or Paste)
  const processFile = useCallback(
    (file: File, onStart?: () => void) => {
      clearObjectUrl()
      const previewUrl = URL.createObjectURL(file)
      objectUrlRef.current = previewUrl
      processImage(file, previewUrl, onStart)
    },
    [clearObjectUrl, processImage],
  )

  // Reset to live viewfinder
  const resetScan = useCallback(
    (onResume?: () => void) => {
      scanIdRef.current++
      clearObjectUrl()
      setFrozenPreviewUrl(null)
      setScanResult(null)
      setScanState('idle')
      onResume?.()
    },
    [clearObjectUrl],
  )

  return {
    scanState,
    analyzingStatus,
    scanResult,
    frozenPreviewUrl,
    isShutterFlashing,
    flashShutter,
    processImage,
    processFile,
    resetScan,
    clearObjectUrl,
  }
}
