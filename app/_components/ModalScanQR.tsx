'use client'

import { Html5Qrcode, Html5QrcodeScannerState } from 'html5-qrcode'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import FormIconButton from '@/_components/LinkFormIconButton'
import { Label } from '@/_components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/_components/ui/radio-group'
import { cn } from '@/_lib/utils'
import ModalBackground from './ModalBackground'

export default function ModalScanQR({
  onScanSuccess,
  onClose,
  isLoading = false,
}: {
  onScanSuccess: (text: string) => void
  onClose: () => void
  isLoading?: boolean
}) {
  const [cameraList, setCameraList] = useState<{ id: string; label: string }[]>(
    [],
  )
  const [cameraToUse, setCameraToUse] = useState<string | null>(null)
  const [scannedText, setScannedText] = useState('')
  const [cameraError, setCameraError] = useState<string | null>(null)

  const rawId = useId()
  const scannerContainerId = `qr-reader-${rawId.replace(/:/g, '')}`

  const isMountedRef = useRef(true)
  const scannerRef = useRef<Html5Qrcode | null>(null)
  const startPromiseRef = useRef<Promise<unknown> | null>(null)

  const stopScanner = useCallback(
    async (scanner: Html5Qrcode) => {
      try {
        if (startPromiseRef.current) {
          await startPromiseRef.current.catch(() => {})
        }
        if (
          scanner.getState() === Html5QrcodeScannerState.SCANNING ||
          scanner.getState() === Html5QrcodeScannerState.PAUSED
        ) {
          await scanner.stop()
        }
        const el = document.getElementById(scannerContainerId)
        if (el) {
          scanner.clear()
        }
      } catch (_e) {
        // Ignore transition errors during teardown
      }
    },
    [scannerContainerId],
  )

  // 1. Discover cameras
  useEffect(() => {
    isMountedRef.current = true
    let isCurrent = true

    async function initCameras() {
      try {
        const cameras = await Html5Qrcode.getCameras()
        if (!isCurrent) return

        if (!cameras?.length) {
          setCameraError('No cameras found.')
          return
        }

        setCameraList(cameras)
        const savedCameraId = window.localStorage.getItem('camera')
        const preferredCamera =
          cameras.find((c) => c.id === savedCameraId)?.id || cameras[0].id

        setCameraToUse(preferredCamera)
      } catch (error) {
        if (!isCurrent) return
        setCameraError('Unable to access camera. Please check permissions.')
        console.error('Camera access error:', error)
      }
    }

    initCameras()

    return () => {
      isCurrent = false
      isMountedRef.current = false
    }
  }, [])

  // 2. Start / stop scanning
  useEffect(() => {
    if (!cameraToUse) return

    let isEffectActive = true

    const scanner = new Html5Qrcode(scannerContainerId, {
      verbose: false,
      useBarCodeDetectorIfSupported: true,
    })
    scannerRef.current = scanner

    const startScanner = async () => {
      try {
        const promise = scanner.start(
          cameraToUse,
          {
            fps: 10,
            qrbox: (viewfinderWidth: number, viewfinderHeight: number) => {
              const minEdgePercentage = 0.7
              const minEdgeSize = Math.min(viewfinderWidth, viewfinderHeight)
              const qrboxSize = Math.floor(minEdgeSize * minEdgePercentage)
              return { width: qrboxSize, height: qrboxSize }
            },
            aspectRatio: 1.0,
          },
          (message: string) => {
            if (isMountedRef.current && isEffectActive) {
              setScannedText(message)
            }
          },
          () => {
            // Frame parse error - ignore
          },
        )

        startPromiseRef.current = promise
        await promise
        startPromiseRef.current = null

        if (!isEffectActive || !isMountedRef.current) {
          await stopScanner(scanner)
        } else {
          setCameraError(null)
        }
      } catch (error) {
        startPromiseRef.current = null
        if (isMountedRef.current && isEffectActive) {
          setCameraError('Failed to start scanner with the selected camera.')
          console.error('Scanner start error:', error)
        }
      }
    }

    startScanner()

    return () => {
      isEffectActive = false
      stopScanner(scanner)
    }
  }, [cameraToUse, scannerContainerId, stopScanner])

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
          'relative grow max-w-3xl rounded-lg px-4 lg:px-8 pt-10 pb-6',
          'bg-shark-50 dark:bg-shark-950',
          'shadow-xs dark:shadow-none shadow-shark-400',
        )}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === 'Escape') return
          e.stopPropagation()
        }}
        role="dialog"
        aria-modal="true"
        aria-label="Scan QR or barcode"
      >
        <div className="flex flex-col gap-y-4 items-center">
          <p className="text-center text-sm text-gray-500">
            {cameraError ? (
              <span className="text-red-500 dark:text-red-400">
                {cameraError}
              </span>
            ) : scannedText ? (
              `Scanned text: ${scannedText}`
            ) : (
              <span>Wait for scan...</span>
            )}
          </p>
          {scannedText ? (
            <button
              type="button"
              className={cn(
                'flex mb-2 items-center w-fit gap-x-2 px-6 py-2 text-white rounded-md',
                'bg-linear-to-b',
                'from-sinbad-400 from-50% to-sinbad-500',
                'hover:from-sinbad-500 hover:to-sinbad-600',
                'dark:from-sinbad-800 dark:from-50% dark:to-sinbad-900',
                'dark:hover:from-sinbad-700 dark:hover:to-sinbad-800',
                isLoading || cameraError
                  ? 'cursor-default opacity-50'
                  : 'hover:bg-sinbad-500 active:bg-shark-700 dark:hover:bg-sinbad-700 dark:active:bg-shark-600',
              )}
              disabled={!!cameraError}
              onClick={() => onScanSuccess(scannedText)}
            >
              Use this link
            </button>
          ) : (
            <div className="h-10" />
          )}

          {cameraToUse && cameraList.length > 0 ? (
            <RadioGroup
              name="camera"
              defaultValue={cameraToUse}
              onValueChange={(value) => {
                setCameraToUse(value)
                window.localStorage.setItem('camera', value)
              }}
              className="space-y-2"
            >
              {cameraList.map((camera) => (
                <div key={camera.id} className="flex items-center space-x-2">
                  <RadioGroupItem value={camera.id} id={camera.id} />
                  <Label htmlFor={camera.id} className="font-thin">
                    {camera.label}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          ) : null}

          <div
            id={scannerContainerId}
            className={cn(
              'h-auto w-full min-h-[35dvh] flex justify-center items-center border-8 rounded-lg',
              scannedText
                ? 'border-sinbad-400'
                : 'border-shark-400 dark:border-shark-600',
            )}
          />
        </div>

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
