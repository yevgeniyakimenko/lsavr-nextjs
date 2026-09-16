'use client'

import { type DragEvent, useCallback, useEffect, useRef, useState } from 'react'
import FormIconButton from '@/_components/LinkFormIconButton'
import ModalBackground from '@/_components/ModalBackground'
import { cn } from '@/_lib/utils'
import { ScanControls } from './scan-qr/ScanControls'
import { ScanHeader } from './scan-qr/ScanHeader'
import { ScanViewfinder } from './scan-qr/ScanViewfinder'
import { useCameraStream } from './scan-qr/useCameraStream'
import { useImageScan } from './scan-qr/useImageScan'

export default function ModalScanQR({
  onScanSuccess,
  onClose,
  isLoading = false,
}: {
  onScanSuccess: (text: string) => void
  onClose: () => void
  isLoading?: boolean
}) {
  const [isDraggingOver, setIsDraggingOver] = useState(false)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const {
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
    clearObjectUrl: clearCameraObjectUrl,
  } = useCameraStream()

  const {
    scanState,
    analyzingStatus,
    scanResult,
    frozenPreviewUrl,
    isShutterFlashing,
    flashShutter,
    processImage,
    processFile,
    resetScan,
  } = useImageScan()

  const scanStateRef = useRef(scanState)
  scanStateRef.current = scanState
  const isLoadingRef = useRef(isLoading)
  isLoadingRef.current = isLoading

  // Handle Shutter Tap
  const handleSnap = useCallback(async () => {
    if (scanState !== 'idle' || isCameraLoading || cameraError) return

    flashShutter()

    const frame = await captureFrame()
    if (!frame) {
      setCameraError('Unable to capture camera frame. Please try again.')
      return
    }

    await processImage(frame.blob, frame.previewUrl, pauseCamera)
  }, [
    scanState,
    isCameraLoading,
    cameraError,
    flashShutter,
    captureFrame,
    processImage,
    pauseCamera,
    setCameraError,
  ])

  // Handle Image File (Upload or Paste)
  const handleImageFile = useCallback(
    (file: File) => {
      processFile(file, pauseCamera)
    },
    [processFile, pauseCamera],
  )

  // Reset to live viewfinder
  const handleRetake = useCallback(() => {
    clearCameraObjectUrl()
    resetScan(resumeCamera)
  }, [resetScan, resumeCamera, clearCameraObjectUrl])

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
  const handleDragOver = (e: DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (!isDraggingOver) setIsDraggingOver(true)
  }

  const handleDragLeave = (e: DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.currentTarget.contains(e.relatedTarget as Node)) return
    setIsDraggingOver(false)
  }

  const handleDrop = (e: DragEvent) => {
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
          <ScanHeader
            scanState={scanState}
            analyzingStatus={analyzingStatus}
            cameraError={cameraError}
          />

          <ScanViewfinder
            scannerContainerId={scannerContainerId}
            scanState={scanState}
            isCameraLoading={isCameraLoading}
            cameraError={cameraError}
            frozenPreviewUrl={frozenPreviewUrl}
            isShutterFlashing={isShutterFlashing}
            isDraggingOver={isDraggingOver}
            analyzingStatus={analyzingStatus}
            scanResult={scanResult}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onChooseImage={() => fileInputRef.current?.click()}
            onCancelAnalyzing={handleRetake}
            onUseLink={onScanSuccess}
            onScanAnother={handleRetake}
            onRetake={handleRetake}
          />

          <ScanControls
            scanState={scanState}
            isCameraLoading={isCameraLoading}
            cameraError={cameraError}
            isLoading={isLoading}
            cameraList={cameraList}
            cameraToUse={cameraToUse}
            onCameraChange={selectCamera}
            onSnap={handleSnap}
            onFileSelect={handleImageFile}
            fileInputRef={fileInputRef}
          />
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
