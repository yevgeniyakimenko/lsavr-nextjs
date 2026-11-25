import type React from 'react'
import { useEffect, useId, useRef } from 'react'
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
  const isSelectDisabled = scanState === 'analyzing' || isLoading

  const idPrefix = useId()
  const cameraLabelId = `${idPrefix}-camera`
  const snapRef = useRef<HTMLButtonElement>(null)
  const selectRef = useRef<HTMLButtonElement>(null)
  const prevScanStateRef = useRef(scanState)
  const prevSnapDisabledRef = useRef(isSnapDisabled)

  // Focus drops to <body> when the focused control goes away: an overlay button
  // unmounts on return to the live view, or Snap becomes disabled after a failed
  // capture. Move it to the primary control that is still usable.
  useEffect(() => {
    const prevState = prevScanStateRef.current
    const prevSnapDisabled = prevSnapDisabledRef.current
    prevScanStateRef.current = scanState
    prevSnapDisabledRef.current = isSnapDisabled
    if (scanState !== 'idle') return
    const returnedToIdle = prevState !== 'idle'
    const snapJustDisabled = !prevSnapDisabled && isSnapDisabled
    if (!returnedToIdle && !snapJustDisabled) return
    const active = document.activeElement
    if (active && active !== document.body) return
    const target = isSnapDisabled ? selectRef.current : snapRef.current
    target?.focus()
  }, [scanState, isSnapDisabled])

  return (
    <div className="flex flex-col items-center gap-y-3 w-full max-w-md">
      {/* Shutter Button (Active in Idle State) */}
      <div className="flex items-center justify-center py-1">
        <button
          ref={snapRef}
          type="button"
          onClick={onSnap}
          disabled={isSnapDisabled}
          aria-label="Snap photo"
          className={cn(
            'relative flex items-center justify-center rounded-full p-1 cursor-pointer',
            'size-16 border-4 border-shark-500 shadow-md',
            'bg-shark-100 dark:bg-shark-900 transition-[border-color,background-color,scale]',
            'enabled:hover:border-sinbad-600 dark:enabled:hover:border-sinbad-400',
            'enabled:active:bg-shark-200 dark:enabled:active:bg-shark-800 motion-safe:enabled:active:scale-90',
            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-shark-950 dark:focus-visible:outline-shark-300',
            'disabled:opacity-40 disabled:cursor-not-allowed',
          )}
        >
          <span className="size-11 rounded-full bg-white dark:bg-shark-100 flex items-center justify-center shadow-inner">
            <RiCameraLine
              aria-hidden="true"
              size={22}
              className="text-shark-900"
            />
          </span>
        </button>
      </div>

      <span className="text-[0.6875rem] text-shark-600 dark:text-shark-400">
        or
      </span>

      {/* Secondary Actions & Shortcuts */}
      <div className="flex flex-col items-center justify-center gap-x-4 gap-y-2 text-sm">
        <button
          ref={selectRef}
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isSelectDisabled}
          className={cn(
            'flex items-center gap-x-1.5 px-3 py-1.5 rounded-md font-medium transition-colors cursor-pointer',
            'border border-shark-300 dark:border-shark-700',
            'bg-white dark:bg-shark-900 text-shark-700 dark:text-shark-200',
            'enabled:hover:bg-shark-100 dark:enabled:hover:bg-shark-800',
            'enabled:active:bg-shark-200 dark:enabled:active:bg-shark-700 shadow-xs',
            'disabled:opacity-50 disabled:cursor-not-allowed',
          )}
        >
          <RiImage2Line aria-hidden="true" size={15} />
          Select image
        </button>

        <span className="text-[0.6875rem] text-center text-shark-600 dark:text-shark-400">
          you can also paste using{' '}
          <kbd className="font-sans px-1 py-0.5 rounded bg-shark-200 dark:bg-shark-800 text-shark-700 dark:text-shark-200">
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
          <span
            id={cameraLabelId}
            className="text-[0.6875rem] text-shark-600 dark:text-shark-400"
          >
            Camera:
          </span>
          <RadioGroup
            name="camera"
            value={cameraToUse}
            onValueChange={onCameraChange}
            aria-labelledby={cameraLabelId}
            className="flex flex-wrap gap-x-3 gap-y-2"
          >
            {cameraList.map((camera, index) => {
              const itemId = `${idPrefix}-camera-${index}`
              return (
                <div key={camera.id} className="flex items-center gap-x-1.5">
                  <RadioGroupItem value={camera.id} id={itemId} />
                  <Label
                    htmlFor={itemId}
                    className="text-xs font-light cursor-pointer text-shark-700 dark:text-shark-300"
                  >
                    {camera.label || `Camera ${index + 1}`}
                  </Label>
                </div>
              )
            })}
          </RadioGroup>
        </div>
      ) : null}
    </div>
  )
}
