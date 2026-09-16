import type React from 'react'
import { cn } from '@/_lib/utils'
import {
  CameraCornerReticles,
  CameraErrorOverlay,
  CameraLoadingOverlay,
  DragDropOverlay,
  ScanAnalyzingOverlay,
  ScanNotFoundOverlay,
  ScanSuccessOverlay,
} from './ScanOverlays'
import type { ScanResult, ScanState } from './types'

interface ScanViewfinderProps {
  scannerContainerId: string
  scanState: ScanState
  isCameraLoading: boolean
  cameraError: string | null
  frozenPreviewUrl: string | null
  isShutterFlashing: boolean
  isDraggingOver: boolean
  analyzingStatus: string
  scanResult: ScanResult | null
  onDragOver: (e: React.DragEvent) => void
  onDragLeave: (e: React.DragEvent) => void
  onDrop: (e: React.DragEvent) => void
  onChooseImage: () => void
  onCancelAnalyzing: () => void
  onUseLink: (url: string) => void
  onScanAnother: () => void
  onRetake: () => void
}

export function ScanViewfinder({
  scannerContainerId,
  scanState,
  isCameraLoading,
  cameraError,
  frozenPreviewUrl,
  isShutterFlashing,
  isDraggingOver,
  analyzingStatus,
  scanResult,
  onDragOver,
  onDragLeave,
  onDrop,
  onChooseImage,
  onCancelAnalyzing,
  onUseLink,
  onScanAnother,
  onRetake,
}: ScanViewfinderProps) {
  return (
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
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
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
        <CameraLoadingOverlay />
      )}

      {/* Viewfinder Framing Corner Reticles (Idle state) */}
      {scanState === 'idle' && !cameraError && !isCameraLoading && (
        <CameraCornerReticles />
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
      {isDraggingOver && <DragDropOverlay />}

      {/* Camera Error Fallback View */}
      {cameraError && scanState === 'idle' && (
        <CameraErrorOverlay onChooseImage={onChooseImage} />
      )}

      {/* Analyzing State Overlay */}
      {scanState === 'analyzing' && (
        <ScanAnalyzingOverlay
          analyzingStatus={analyzingStatus}
          onCancel={onCancelAnalyzing}
        />
      )}

      {/* Success State Overlay */}
      {scanState === 'success' && scanResult?.url && (
        <ScanSuccessOverlay
          scanResult={scanResult}
          onUseLink={onUseLink}
          onScanAnother={onScanAnother}
        />
      )}

      {/* Not Found State Overlay */}
      {scanState === 'not_found' && (
        <ScanNotFoundOverlay scanResult={scanResult} onRetake={onRetake} />
      )}
    </section>
  )
}
