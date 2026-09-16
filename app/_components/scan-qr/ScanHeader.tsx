import type { ScanState } from './types'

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

  if (scanState === 'analyzing') {
    subtitle = analyzingStatus
  } else if (scanState === 'success') {
    subtitle = 'Link detected successfully'
  } else if (scanState === 'not_found') {
    subtitle = 'No link detected in image'
  } else if (cameraError) {
    subtitle = cameraError
  }

  return (
    <div className="text-center px-4">
      <h2 className="text-base font-semibold text-shark-900 dark:text-shark-100">
        Scan link
      </h2>
      <p className="text-xs text-shark-500 dark:text-shark-400 mt-0.5">
        {subtitle}
      </p>
    </div>
  )
}
