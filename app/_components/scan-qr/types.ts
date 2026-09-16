import type { ScanResult } from '@/_lib/scanner/pipeline'

export type ScanState = 'idle' | 'analyzing' | 'success' | 'not_found'

export interface CameraDevice {
  id: string
  label: string
}

export type { ScanResult }
