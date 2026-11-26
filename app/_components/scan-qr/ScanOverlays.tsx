import { useEffect, useId, useRef } from 'react'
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

/**
 * The control that triggered an overlay (Snap, Select image, Cancel…) is
 * disabled or unmounted when the overlay appears, which drops focus to <body>.
 * Move focus to the overlay's primary action instead.
 */
function useFocusOnMount<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  useEffect(() => {
    ref.current?.focus()
  }, [])
  return ref
}

// Scrolls instead of clipping when enlarged text outgrows the fixed-height
// viewfinder; `safe` centering keeps the top reachable once it overflows.
const scrollableOverlay = 'overflow-y-auto justify-center-safe'

// Spinners slow down rather than stop under reduced motion, so activity stays visible.
const spinner =
  'motion-safe:animate-spin motion-reduce:animate-[spin_6s_linear_infinite]'

// A transparent border becomes visible in forced colors mode, which drops
// background colors and gradients and would leave filled buttons without an edge.
const filledButtonEdge = 'border border-transparent'

export function CameraLoadingOverlay() {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center bg-shark-950 text-shark-300 gap-2 z-5">
      <RiLoader4Line
        aria-hidden="true"
        size={32}
        className={cn(spinner, 'text-sinbad-400')}
      />
      <progress aria-label="Starting camera" className="sr-only" />
      <span className="text-xs font-light">Starting camera…</span>
    </div>
  )
}

export function DragDropOverlay() {
  return (
    <div className="absolute inset-0 bg-sinbad-950/90 border-2 border-dashed border-sinbad-400 flex flex-col items-center justify-center text-white z-35 backdrop-blur-xs">
      <RiImage2Line
        aria-hidden="true"
        size={44}
        className="motion-safe:animate-bounce mb-2 text-sinbad-300"
      />
      <p className="text-sm font-medium">Drop image here to scan</p>
    </div>
  )
}

interface CameraErrorOverlayProps {
  onChooseImage: () => void
}

export function CameraErrorOverlay({ onChooseImage }: CameraErrorOverlayProps) {
  return (
    <div
      className={cn(
        'absolute inset-0 flex flex-col items-center p-6 text-center bg-shark-100 dark:bg-shark-900 z-10',
        scrollableOverlay,
      )}
    >
      <RiUploadCloud2Line
        aria-hidden="true"
        size={40}
        className="shrink-0 text-shark-400 dark:text-shark-500 mb-2"
      />
      <p className="text-sm text-shark-600 dark:text-shark-300 max-w-xs mb-3">
        Camera unavailable. You can upload an image or paste a screenshot.
      </p>
      <button
        type="button"
        onClick={onChooseImage}
        className={cn(
          'px-4 py-2 text-sm font-medium rounded-md bg-sinbad-600 hover:bg-sinbad-700 text-white shadow-xs cursor-pointer transition-colors',
          filledButtonEdge,
        )}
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
  const cancelRef = useFocusOnMount<HTMLButtonElement>()

  return (
    <div
      className={cn(
        'absolute inset-0 bg-shark-950/80 backdrop-blur-xs flex flex-col items-center text-white p-6 z-20 text-center',
        scrollableOverlay,
      )}
    >
      <div
        aria-hidden="true"
        className="relative flex shrink-0 items-center justify-center mb-3"
      >
        <div className="absolute size-12 rounded-full border-2 border-sinbad-400/30 motion-safe:animate-ping" />
        <RiLoader4Line size={38} className={cn(spinner, 'text-sinbad-400')} />
      </div>
      {/* Indeterminate progress (no value) exposes the busy state without a noisy live region */}
      <progress aria-label="Scanning image" className="sr-only" />
      <p className="text-sm font-semibold text-white">{analyzingStatus}</p>
      <p className="text-xs text-shark-200 mt-1 font-light">
        Analyzing QR code, barcode, or text
      </p>
      <button
        ref={cancelRef}
        type="button"
        onClick={onCancel}
        className="cursor-pointer mt-4 px-3 py-1.5 text-xs text-shark-200 hover:text-white rounded border border-shark-700 bg-shark-900/60 transition-colors"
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
  /** Text of the button that accepts the result */
  useLabel?: string
}

export function ScanSuccessOverlay({
  scanResult,
  onUseLink,
  onScanAnother,
  useLabel = 'Use this link',
}: ScanSuccessOverlayProps) {
  const useLinkRef = useFocusOnMount<HTMLButtonElement>()
  const linkLabelId = useId()
  const linkUrlId = useId()

  if (!scanResult.url) return null

  return (
    <div
      className={cn(
        'absolute inset-0 bg-shark-950/85 backdrop-blur-xs flex flex-col items-center text-white p-5 z-20 text-center',
        scrollableOverlay,
      )}
    >
      <div
        aria-hidden="true"
        className="size-11 shrink-0 rounded-full bg-sinbad-500/20 border border-sinbad-400 text-sinbad-400 flex items-center justify-center mb-2.5 shadow-lg"
      >
        <RiCheckLine size={24} />
      </div>
      <div className="flex flex-wrap items-center justify-center gap-1.5 mb-2">
        <span className="text-[0.6875rem] px-2 py-0.5 rounded-full bg-sinbad-900/80 border border-sinbad-600 text-sinbad-200 font-medium uppercase tracking-wider">
          {scanResult.source === 'ocr' ? 'OCR Text' : 'QR / Barcode'}
        </span>
        {scanResult.source === 'ocr' && (
          <span className="text-[0.6875rem] text-sinbad-300 font-light">
            Detected link from text
          </span>
        )}
      </div>
      <p id={linkLabelId} className="text-[0.6875rem] text-shark-300 mb-1">
        Detected Link:
      </p>
      <section
        aria-labelledby={linkLabelId}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: a scroll container with no focusable content must be focusable so keyboard users can scroll a long URL
        tabIndex={0}
        className="w-full max-w-xs max-h-20 shrink-0 overflow-y-auto bg-shark-900/90 border border-shark-700 rounded-md p-2.5 mb-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sinbad-300"
      >
        <div className="flex items-start gap-x-2">
          <RiLinksLine
            aria-hidden="true"
            size={15}
            className="text-sinbad-400 shrink-0 mt-0.5"
          />
          <span
            id={linkUrlId}
            className="text-sm font-mono text-shark-100 wrap-anywhere select-all"
          >
            {scanResult.url}
          </span>
        </div>
      </section>
      <div className="flex flex-col sm:flex-row items-center gap-2.5">
        <button
          ref={useLinkRef}
          aria-describedby={linkUrlId}
          type="button"
          onClick={() => scanResult.url && onUseLink(scanResult.url)}
          className={cn(
            'flex items-center gap-x-2 px-5 py-2 text-sm font-medium text-white rounded-md cursor-pointer',
            'bg-linear-to-b from-sinbad-600 from-50% to-sinbad-700 hover:from-sinbad-700 hover:to-sinbad-800',
            'dark:from-sinbad-800 dark:from-50% dark:to-sinbad-900 dark:hover:from-sinbad-700 dark:hover:to-sinbad-800',
            'shadow-md',
            filledButtonEdge,
          )}
        >
          {useLabel}
        </button>
        <button
          type="button"
          onClick={onScanAnother}
          className={cn(
            'flex items-center gap-x-1.5 px-4 py-1.5 text-sm font-medium text-white rounded-md bg-shark-700 hover:bg-shark-600 active:bg-shark-800 transition-colors cursor-pointer shadow-xs',
            filledButtonEdge,
          )}
        >
          <RiRefreshLine aria-hidden="true" size={13} />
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
  const retakeRef = useFocusOnMount<HTMLButtonElement>()
  const messageId = useId()

  return (
    <div
      className={cn(
        'absolute inset-0 bg-shark-950/85 backdrop-blur-xs flex flex-col items-center text-white p-5 z-20 text-center',
        scrollableOverlay,
      )}
    >
      <div
        aria-hidden="true"
        className="size-11 shrink-0 rounded-full bg-jaffa-500/20 border border-jaffa-400 text-jaffa-400 flex items-center justify-center mb-2.5 shadow-lg"
      >
        <RiAlertLine size={24} />
      </div>
      <h2 className="text-base font-semibold text-white mb-1">No link found</h2>
      <div
        id={messageId}
        className="text-sm text-shark-300 max-w-xs mb-4 font-light"
      >
        {scanResult?.error ? (
          <p>{scanResult.error}</p>
        ) : scanResult?.rawText ? (
          <>
            <p>Text was detected, but no web link was found.</p>
            <p className="mt-1.5 text-xs text-shark-300 font-mono wrap-anywhere line-clamp-3 max-w-xs px-2 py-1 rounded bg-shark-900/60 border border-shark-800">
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
          ref={retakeRef}
          // Focus lands here, so read the reason along with the button
          aria-describedby={messageId}
          type="button"
          onClick={onRetake}
          className={cn(
            'flex items-center gap-x-1.5 px-4 py-1.5 text-sm font-medium text-white rounded-md bg-shark-700 hover:bg-shark-600 active:bg-shark-800 transition-colors cursor-pointer shadow-xs',
            filledButtonEdge,
          )}
        >
          <RiRefreshLine aria-hidden="true" size={14} />
          Retake
        </button>
      </div>
    </div>
  )
}
