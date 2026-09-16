import {
  RiAlertLine,
  RiCheckLine,
  RiImage2Line,
  RiLinksLine,
  RiLoader4Line,
  RiRefreshLine,
  RiUploadCloud2Line,
} from 'react-icons/ri'
import { cn } from '@/_lib/utils'
import type { ScanResult } from './types'

export function CameraLoadingOverlay() {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center bg-shark-950 text-shark-300 gap-2 z-5">
      <RiLoader4Line size={32} className="animate-spin text-sinbad-400" />
      <span className="text-xs font-light">Starting camera...</span>
    </div>
  )
}

export function CameraCornerReticles() {
  return (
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
  )
}

export function DragDropOverlay() {
  return (
    <div className="absolute inset-0 bg-sinbad-950/90 border-2 border-dashed border-sinbad-400 flex flex-col items-center justify-center text-white z-35 backdrop-blur-xs">
      <RiImage2Line size={44} className="animate-bounce mb-2 text-sinbad-300" />
      <p className="text-sm font-medium">Drop image here to scan</p>
    </div>
  )
}

interface CameraErrorOverlayProps {
  onChooseImage: () => void
}

export function CameraErrorOverlay({ onChooseImage }: CameraErrorOverlayProps) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-shark-100 dark:bg-shark-900 z-10">
      <RiUploadCloud2Line
        size={40}
        className="text-shark-400 dark:text-shark-500 mb-2"
      />
      <p className="text-sm text-shark-600 dark:text-shark-300 max-w-xs mb-3">
        Camera unavailable. You can upload an image or paste a screenshot.
      </p>
      <button
        type="button"
        onClick={onChooseImage}
        className="px-4 py-2 text-sm font-medium rounded-md bg-sinbad-500 hover:bg-sinbad-600 text-white shadow-xs cursor-pointer"
      >
        Choose image file
      </button>
    </div>
  )
}

interface ScanAnalyzingOverlayProps {
  analyzingStatus: string
  onCancel: () => void
}

export function ScanAnalyzingOverlay({
  analyzingStatus,
  onCancel,
}: ScanAnalyzingOverlayProps) {
  return (
    <div className="absolute inset-0 bg-shark-950/80 backdrop-blur-xs flex flex-col items-center justify-center text-white p-6 z-20 text-center">
      <div className="relative flex items-center justify-center mb-3">
        <div className="absolute w-12 h-12 rounded-full border-2 border-sinbad-400/30 animate-ping" />
        <RiLoader4Line size={38} className="animate-spin text-sinbad-400" />
      </div>
      <p className="text-sm font-semibold text-white">{analyzingStatus}</p>
      <p className="text-xs text-shark-300 mt-1 font-light">
        Analyzing QR code, barcode, or text
      </p>
      <button
        type="button"
        onClick={onCancel}
        className="cursor-pointer mt-4 px-3 py-1.5 text-xs text-shark-300 hover:text-white rounded border border-shark-700 bg-shark-900/60"
      >
        Cancel
      </button>
    </div>
  )
}

interface ScanSuccessOverlayProps {
  scanResult: ScanResult
  onUseLink: (url: string) => void
  onScanAnother: () => void
}

export function ScanSuccessOverlay({
  scanResult,
  onUseLink,
  onScanAnother,
}: ScanSuccessOverlayProps) {
  if (!scanResult.url) return null

  return (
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
      <p className="text-[11px] text-shark-300 mb-1">Detected Link:</p>
      <div className="w-full max-w-xs max-h-20 overflow-y-auto bg-shark-900/90 border border-shark-700 rounded-md p-2.5 mb-4 text-left">
        <div className="flex items-start gap-x-2">
          <RiLinksLine size={15} className="text-sinbad-400 shrink-0 mt-0.5" />
          <span className="text-sm font-mono text-shark-100 break-all select-all">
            {scanResult.url}
          </span>
        </div>
      </div>
      <div className="flex flex-col sm:flex-row items-center gap-2.5">
        <button
          type="button"
          onClick={() => scanResult.url && onUseLink(scanResult.url)}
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
          onClick={onScanAnother}
          className="flex items-center gap-x-1.5 px-4 py-1.5 text-sm font-medium text-white rounded-md bg-shark-700 hover:bg-shark-600 active:bg-shark-800 transition-colors cursor-pointer shadow-xs"
        >
          <RiRefreshLine size={13} />
          Scan another
        </button>
      </div>
    </div>
  )
}

interface ScanNotFoundOverlayProps {
  scanResult: ScanResult | null
  onRetake: () => void
}

export function ScanNotFoundOverlay({
  scanResult,
  onRetake,
}: ScanNotFoundOverlayProps) {
  return (
    <div className="absolute inset-0 bg-shark-950/85 backdrop-blur-xs flex flex-col items-center justify-center text-white p-5 z-20 text-center">
      <div className="w-11 h-11 rounded-full bg-jaffa-500/20 border border-jaffa-400 text-jaffa-400 flex items-center justify-center mb-2.5 shadow-lg">
        <RiAlertLine size={24} />
      </div>
      <h3 className="text-base font-semibold text-white mb-1">No link found</h3>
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
            <p>Couldn't detect a QR code, barcode, or link in this snapshot.</p>
            <p>Try adjusting lighting or holding closer.</p>
          </>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2.5">
        <button
          type="button"
          onClick={onRetake}
          className="flex items-center gap-x-1.5 px-4 py-1.5 text-sm font-medium text-white rounded-md bg-shark-700 hover:bg-shark-600 active:bg-shark-800 transition-colors cursor-pointer shadow-xs"
        >
          <RiRefreshLine size={14} />
          Retake
        </button>
      </div>
    </div>
  )
}
