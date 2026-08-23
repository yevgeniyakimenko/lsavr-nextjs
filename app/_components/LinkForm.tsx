import { Html5Qrcode } from 'html5-qrcode'
import { useEffect, useMemo, useRef, useState } from 'react'
import { BsUpcScan } from 'react-icons/bs'
import { FaBroom } from 'react-icons/fa6'
import { RiLoader4Line } from 'react-icons/ri'

import FormIconButton from '@/_components/LinkFormIconButton'
import { Label } from '@/_components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/_components/ui/radio-group'
import { cn } from '@/_lib/utils'
import isUrl from '@/_lib/utils/isUrl'
import ModalBackground from './ModalBackground'

export default function LinkForm({
  link,
  description,
  isLoading = false,
  onLinkChange,
  onDescriptionChange,
  onCloseClick,
  onSaveClick,
}: {
  link: string
  description: string
  isLoading: boolean
  onLinkChange: (link: string) => void
  onDescriptionChange: (description: string) => void
  onCloseClick: () => void
  onSaveClick: () => void
}) {
  const [startCamera, setStartCamera] = useState(false)
  const [cameraList, setCameraList] = useState<{ id: string; label: string }[]>(
    [],
  )
  const [cameraToUse, setCameraToUse] = useState<{
    id: string
    label: string
  } | null>(null)
  const [scannedText, setScannedText] = useState('')
  const [cameraError, setCameraError] = useState<string | null>(null)

  const codeScanRef = useRef<Html5Qrcode>(null)

  const scanOptions = useMemo(
    () => ({
      fps: 10,
      qrbox: (viewfinderWidth: number, viewfinderHeight: number) => {
        const minEdgePercentage = 0.7
        const minEdgeSize = Math.min(viewfinderWidth, viewfinderHeight)
        const qrboxSize = Math.floor(minEdgeSize * minEdgePercentage)
        return { width: qrboxSize, height: qrboxSize }
      },
      aspectRatio: 1.0,
      useBarCodeDetectorIfSupported: true,
    }),
    [],
  )

  useEffect(() => {
    let isMounted = true

    if (!startCamera) {
      if (codeScanRef.current?.getState() === 2) {
        codeScanRef.current.stop().catch(() => {})
      }
      setCameraToUse(null)
      setCameraList([])
      setCameraError(null)
      return
    }

    const initScanner = async () => {
      try {
        const cameras = await Html5Qrcode.getCameras()
        if (!isMounted) return

        if (!cameras?.length) {
          setCameraError('No cameras found.')
          return
        }

        setCameraList(cameras)

        const cameraPreference = window.localStorage.getItem('camera')
        const preferredCamera = cameras.find((c) => c.id === cameraPreference)

        setCameraToUse(preferredCamera || cameras[0])
      } catch (error) {
        if (!isMounted) return
        setCameraError('Unable to access camera. Please check permissions.')
        console.error('Camera access error:', error)
      }
    }

    initScanner()

    return () => {
      isMounted = false
      if (codeScanRef.current?.getState() === 2) {
        codeScanRef.current.stop().catch(() => {})
      }
    }
  }, [startCamera])

  useEffect(() => {
    if (!cameraToUse || !startCamera) return

    let isMounted = true
    const scannerId = 'scanner'

    const startScanner = async () => {
      try {
        if (!codeScanRef.current) {
          codeScanRef.current = new Html5Qrcode(scannerId, { verbose: false })
        }

        if (codeScanRef.current.getState() === 2) {
          await codeScanRef.current.stop()
        }

        if (!isMounted) return

        await codeScanRef.current.start(
          cameraToUse.id,
          scanOptions,
          (message: string) => {
            if (isMounted) setScannedText(message)
          },
          () => {
            // Error callback for individual frame failures, usually safe to ignore
          },
        )
        setCameraError(null)
      } catch (error) {
        if (isMounted) {
          setCameraError('Failed to start scanner with the selected camera.')
        }
        console.error('Scanner start error:', error)
      }
    }

    startScanner()

    return () => {
      isMounted = false
      if (codeScanRef.current?.getState() === 2) {
        codeScanRef.current.stop().catch(() => {})
      }
    }
  }, [cameraToUse, scanOptions, startCamera])

  return (
    <>
      <div
        className={cn(
          'relative grow max-w-3xl rounded-lg px-4 lg:px-8 pt-10 pb-6',
          'bg-shark-50 dark:bg-shark-950',
          'shadow-xs dark:shadow-none shadow-shark-400',
        )}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <form className="flex flex-col gap-y-5">
          <div className="flex flex-col gap-y-2.5">
            <label htmlFor="link" className="block font-medium">
              Link
            </label>

            <div className="flex gap-x-4">
              <input
                type="url"
                name="link"
                id="link"
                placeholder="Your link here"
                maxLength={2048}
                value={link}
                spellCheck={false}
                // biome-ignore lint/a11y/noAutofocus: UX reasons
                autoFocus
                className={cn(
                  'w-full px-3 py-2 rounded-md outline-solid outline-0 font-light',
                  'bg-shark-50 dark:bg-shark-950 dark:focus:bg-shark-900',
                  'border border-shark-300 focus:border-shark-400',
                  'dark:border-shark-800 dark:focus:border-shark-600',
                )}
                onChange={(e) => onLinkChange(e.target.value)}
              />

              {isUrl(link) && (
                <button
                  className={cn(
                    'opacity-80 flex items-center justify-center rounded-sm w-[42px] shrink-0 cursor-pointer',
                    'shadow-xs shadow-shark-600 dark:shadow-none',
                    'bg-white dark:bg-shark-900 dark:border dark:border-shark-500',
                    isLoading
                      ? 'cursor-default'
                      : 'hover:opacity-100 active:bg-shark-50 dark:hover:bg-shark-800 dark:active:bg-shark-400',
                  )}
                  type="button"
                  onClick={() => {
                    onLinkChange(removeQuery(link))
                  }}
                  title={'Clean up the link'}
                >
                  <FaBroom
                    size={18}
                    className="text-black dark:text-shark-50"
                  />
                </button>
              )}

              <button
                className={cn(
                  'opacity-80 flex items-center justify-center rounded-sm w-[42px] shrink-0 cursor-pointer',
                  'shadow-xs shadow-shark-600 dark:shadow-none',
                  'bg-white dark:bg-shark-900 dark:border dark:border-shark-500',
                  isLoading
                    ? 'cursor-default'
                    : 'hover:opacity-100 active:bg-shark-50 dark:hover:bg-shark-800 dark:active:bg-shark-400',
                )}
                type="button"
                onClick={() => {
                  setStartCamera(true)
                  setScannedText('')
                }}
                title={'Scan QR or barcode'}
              >
                <BsUpcScan
                  size={18}
                  className="text-black dark:text-shark-50"
                />
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-y-2.5">
            <label htmlFor="description" className="block font-medium">
              Description
            </label>
            <textarea
              name="description"
              id="description"
              placeholder="Add your description for the link"
              maxLength={512}
              value={description}
              className={cn(
                'resize-none w-full h-24 px-3 py-2 rounded-md outline-solid outline-0 font-light',
                'bg-shark-50 dark:bg-shark-950 dark:focus:bg-shark-900',
                'border border-shark-300 focus:border-shark-400',
                'dark:border-shark-800 dark:focus:border-shark-600',
              )}
              onChange={(e) => onDescriptionChange(e.target.value)}
            />
          </div>

          <div className="flex justify-center">
            <button
              type="submit"
              disabled={isLoading || !link || !isUrl(link)}
              className={cn(
                'flex items-center gap-x-2 px-6 py-2 text-white rounded-md transition-all',
                'bg-linear-to-b',
                'from-sinbad-400 from-50% to-sinbad-500',
                'hover:from-sinbad-500 hover:to-sinbad-600',
                'dark:from-sinbad-800 dark:from-50% dark:to-sinbad-900',
                'dark:hover:from-sinbad-700 dark:hover:to-sinbad-800',
                isLoading || !link || !isUrl(link)
                  ? 'opacity-50 cursor-not-allowed grayscale-[0.2]'
                  : 'cursor-pointer hover:bg-sinbad-500 active:bg-shark-700' +
                      ' dark:hover:bg-sinbad-700 dark:active:bg-shark-600',
              )}
              onClick={(e) => {
                e.preventDefault()
                onSaveClick()
              }}
            >
              {isLoading && (
                <div className="-ml-0.5">
                  <RiLoader4Line className="animate-spin" size={20} />
                </div>
              )}
              Save link
            </button>
          </div>
        </form>

        <div className="absolute top-4 right-4 flex gap-x-4">
          <FormIconButton
            icon="close"
            onClick={onCloseClick}
            isLoading={isLoading}
          />
        </div>
      </div>

      {startCamera && (
        <ModalBackground
          className="z-10"
          onClick={(e) => {
            e.stopPropagation()
            setStartCamera(false)
          }}
        >
          <div
            className={cn(
              'relative grow max-w-3xl rounded-lg px-4 lg:px-8 pt-10 pb-6',
              'bg-shark-50 dark:bg-shark-950',
              'shadow-xs dark:shadow-none shadow-shark-400',
            )}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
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
                    isLoading || Boolean(cameraError)
                      ? 'cursor-default opacity-50'
                      : 'hover:bg-sinbad-500 active:bg-shark-700' +
                          ' dark:hover:bg-sinbad-700 dark:active:bg-shark-600',
                  )}
                  disabled={Boolean(cameraError)}
                  onClick={() => {
                    onLinkChange(scannedText)
                    setStartCamera(false)
                  }}
                >
                  Use this link
                </button>
              ) : (
                <div className="h-10" />
              )}

              {cameraToUse && cameraList.length ? (
                <RadioGroup
                  name="camera"
                  defaultValue={cameraToUse?.id}
                  onValueChange={(value) => {
                    const camera =
                      cameraList.find((camera) => camera.id === value) || null
                    setCameraToUse(camera)
                    window.localStorage.setItem('camera', camera?.id || '')
                  }}
                  className="space-y-2"
                >
                  {cameraList.map((camera) => (
                    <div
                      key={camera.id}
                      className="flex items-center space-x-2"
                    >
                      <RadioGroupItem value={camera.id} id={camera.id} />
                      <Label htmlFor={camera.id} className="font-thin">
                        {camera.label}
                      </Label>
                    </div>
                  ))}
                </RadioGroup>
              ) : null}

              <div
                id="scanner"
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
                onClick={() => {
                  setStartCamera(false)
                }}
                isLoading={isLoading}
              />
            </div>
          </div>
        </ModalBackground>
      )}
    </>
  )
}

function removeQuery(url: string) {
  try {
    const parsed = new URL(url)
    const trackingParams = [
      'utm_source',
      'utm_medium',
      'utm_campaign',
      'utm_term',
      'utm_content',
      'fbclid',
      'gclid',
      'dclid',
      'msclkid',
      'mc_eid',
      'igshid',
      'ref',
      'ref_src',
      'ref_url',
      'si',
    ]
    for (const param of trackingParams) {
      parsed.searchParams.delete(param)
    }

    const keysToDelete: string[] = []
    parsed.searchParams.forEach((_, key) => {
      if (key.startsWith('utm_') || key.startsWith('ref_')) {
        keysToDelete.push(key)
      }
    })
    for (const key of keysToDelete) {
      parsed.searchParams.delete(key)
    }

    if (parsed.pathname.includes('/ref=')) {
      parsed.pathname = parsed.pathname.split('/ref=')[0]
    }

    let result = parsed.toString()
    if (result.endsWith('?')) {
      result = result.slice(0, -1)
    }
    return result
  } catch (_e) {
    const cleanedURL = url.split('?')[0]
    if (cleanedURL.includes('/ref=')) {
      return cleanedURL.split('/ref=')[0]
    }
    return cleanedURL
  }
}
