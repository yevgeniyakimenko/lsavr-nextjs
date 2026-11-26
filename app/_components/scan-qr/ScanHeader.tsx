import type { ScanState } from './types'

export const SCAN_TITLE_ID = 'scan-modal-title'

interface ScanHeaderProps {
  scanState: ScanState
  analyzingStatus: string
  cameraError: string | null
}

export function ScanHeader({
  scanState,
  analyzingStatus,
  cameraError,
}: ScanHeaderProps) {
  let subtitle = 'Frame the QR code or link and tap Snap'
  // Only outcomes are announced; interim "Reading…"/"Loading…" steps would be noise.
  let announcement = ''

  if (scanState === 'analyzing') {
    subtitle = analyzingStatus
  } else if (scanState === 'success') {
    subtitle = 'Link detected successfully'
    announcement = subtitle
  } else if (scanState === 'not_found') {
    subtitle = 'No link detected in image'
    announcement = subtitle
  } else if (cameraError) {
    subtitle = cameraError
    announcement = subtitle
  }

  return (
    <div className="text-center px-4">
      <h1
        id={SCAN_TITLE_ID}
        className="text-base font-semibold text-shark-900 dark:text-shark-100"
      >
        Scan link
      </h1>
      <p className="text-xs text-shark-600 dark:text-shark-400 mt-0.5">
        {subtitle}
      </p>
      {/* Always mounted so screen readers pick up changes to its content */}
      <p role="status" className="sr-only">
        {announcement}
      </p>
    </div>
  )
}
