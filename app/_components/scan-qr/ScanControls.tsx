import type React from 'react'
import { RiCameraLine, RiImage2Line } from 'react-icons/ri'
import { Label } from '@/_components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/_components/ui/radio-group'
import { cn } from '@/_lib/utils'
import type { CameraDevice, ScanState } from './types'

interface ScanControlsProps {
  scanState: ScanState
  isCameraLoading: boolean
  cameraError: string | null
  isLoading: boolean
  cameraList: CameraDevice[]
  cameraToUse: string | null
  onCameraChange: (cameraId: string) => void
  onSnap: () => void
  onFileSelect: (file: File) => void
  fileInputRef: React.RefObject<HTMLInputElement | null>
}

export function ScanControls({
  scanState,
  isCameraLoading,
  cameraError,
  isLoading,
  cameraList,
  cameraToUse,
  onCameraChange,
  onSnap,
  onFileSelect,
  fileInputRef,
}: ScanControlsProps) {
  const isSnapDisabled =
    isCameraLoading || Boolean(cameraError) || scanState !== 'idle' || isLoading

  return (
    <div className="flex flex-col items-center gap-y-3 w-full max-w-md">
      {/* Shutter Button (Active in Idle State) */}
      <div className="flex items-center justify-center py-1">
        <button
          type="button"
          onClick={onSnap}
          disabled={isSnapDisabled}
          aria-label="Capture still frame"
          title="Snap photo"
          className={cn(
            'relative flex items-center justify-center rounded-full p-1 transition-all focus:outline-none',
            'w-16 h-16 border-4 border-shark-300 dark:border-shark-600 shadow-md',
            'bg-shark-100 dark:bg-shark-900 hover:border-sinbad-400 dark:hover:border-sinbad-400',
            'active:scale-90 transition-transform cursor-pointer',
            isSnapDisabled &&
              'opacity-40 cursor-not-allowed hover:border-shark-300 active:scale-100',
          )}
        >
          <span className="w-11 h-11 rounded-full bg-white dark:bg-shark-100 flex items-center justify-center shadow-inner">
            <RiCameraLine size={22} className="text-shark-900" />
          </span>
        </button>
      </div>

      <span className="text-[11px] text-shark-400 dark:text-shark-500">or</span>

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
            onFileSelect(file)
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
            onValueChange={onCameraChange}
            className="flex flex-wrap gap-x-3 gap-y-2"
          >
            {cameraList.map((camera) => (
              <div key={camera.id} className="flex items-center space-x-1.5">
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
  )
}
