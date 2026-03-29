import classNames from 'classnames'
import { Html5Qrcode } from 'html5-qrcode'
import { useEffect, useMemo, useRef, useState } from 'react'
import { BsUpcScan } from 'react-icons/bs'
import { FaBroom } from 'react-icons/fa6'

import FormIconButton from '@/_components/LinkFormIconButton'
import { Label } from '@/_components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/_components/ui/radio-group'
import isUrl from '@/_lib/utils/isUrl'
import { RiLoader4Line } from 'react-icons/ri'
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
  const [showScanner, setShowScanner] = useState(false)
  const [startCamera, setStartCamera] = useState(false)
  const [cameraList, setCameraList] = useState<{ id: string; label: string }[]>(
    []
  )
  const [cameraToUse, setCameraToUse] = useState<{
    id: string
    label: string
  } | null>(null)
  const [scannedText, setScannedText] = useState('')

  const codeScanRef = useRef<Html5Qrcode>(null)

  const scanOptions = useMemo(
    () => ({
      fps: 8,
      qrbox: { width: 180, height: 180 },
    }),
    []
  )

  useEffect(() => {
    if (!startCamera) {
      codeScanRef.current?.stop()
      setCameraToUse(null)
      setCameraList([])
      return
    }

    codeScanRef.current = new Html5Qrcode('scanner')
    Html5Qrcode.getCameras()
      .then((cameras) => {
        if (!cameras || !cameras.length) {
          setStartCamera(false)
          return
        }

        setCameraList(cameras)
        setCameraToUse(cameras[0])

        const cameraPreference = window.localStorage.getItem('camera')
        const preferredCamera = cameras.find((c) => c.id === cameraPreference)

        if (preferredCamera) {
          setCameraToUse(preferredCamera)
        } else {
          setCameraToUse(cameras[0])
          window.localStorage.setItem('camera', cameras[0].id)
        }
      })
      .catch((error) => {
        console.log(error)
      })
  }, [startCamera, scanOptions])

  useEffect(() => {
    if (!cameraToUse) return

    if (codeScanRef.current?.getState() === 2) {
      // console.log('Stopping scanner')
      codeScanRef.current?.stop().then(() => {
        // console.log('Starting scanner after closing')
        codeScanRef.current?.start(
          cameraToUse.id,
          scanOptions,
          (message: string) => {
            // console.log('scanned message:', message)
            setScannedText(message)
          },
          (error: any) => {
            // console.log(error)
          }
        )
      })
      return
    }

    // console.log('Starting scanner')

    codeScanRef.current?.start(
      cameraToUse.id,
      scanOptions,
      (message: string) => {
        // console.log('scanned message:', message)
        setScannedText(message)
      },
      (error: any) => {
        // console.log(error)
      }
    )
  }, [cameraToUse, scanOptions])

  return (
    <>
      <div
        className={classNames(
          'relative grow max-w-3xl rounded-lg px-4 lg:px-8 pt-10 pb-6',
          'bg-shark-50 dark:bg-shark-950',
          'shadow-xs dark:shadow-none shadow-shark-400'
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <form className='flex flex-col gap-y-5'>
          <div className='flex flex-col gap-y-2.5'>
            <label htmlFor='link' className='block font-medium'>
              Link
            </label>

            <div className='flex gap-x-4'>
              <input
                type='url'
                name='link'
                id='link'
                placeholder='Your link here'
                value={link}
                spellCheck={false}
                autoFocus
                className={classNames(
                  'w-full px-3 py-2 rounded-md outline-solid outline-0 font-light',
                  'bg-shark-50 dark:bg-shark-950 dark:focus:bg-shark-900',
                  'border border-shark-300 focus:border-shark-400',
                  'dark:border-shark-800 dark:focus:border-shark-600'
                )}
                onChange={(e) => onLinkChange(e.target.value)}
              />

              {isUrl(link) && (
                <button
                  className={classNames(
                    'opacity-80 flex items-center justify-center rounded-sm w-[42px] shrink-0 cursor-pointer',
                    'shadow-xs shadow-shark-600 dark:shadow-none',
                    'bg-white dark:bg-shark-900 dark:border dark:border-shark-500',
                    isLoading
                      ? 'cursor-default'
                      : 'hover:opacity-100 active:bg-shark-50 dark:hover:bg-shark-800 dark:active:bg-shark-400'
                  )}
                  type='button'
                  onClick={() => {
                    onLinkChange(removeQuery(link))
                  }}
                  title={'Clean up the link'}
                >
                  <FaBroom
                    size={18}
                    className='text-black dark:text-shark-50'
                  />
                </button>
              )}

              <button
                className={classNames(
                  'opacity-80 flex items-center justify-center rounded-sm w-[42px] shrink-0 cursor-pointer',
                  'shadow-xs shadow-shark-600 dark:shadow-none',
                  'bg-white dark:bg-shark-900 dark:border dark:border-shark-500',
                  isLoading
                    ? 'cursor-default'
                    : 'hover:opacity-100 active:bg-shark-50 dark:hover:bg-shark-800 dark:active:bg-shark-400'
                )}
                type='button'
                onClick={() => {
                  setStartCamera(true)
                  setScannedText('')
                }}
                title={'Scan QR or barcode'}
              >
                <BsUpcScan
                  size={18}
                  className='text-black dark:text-shark-50'
                />
              </button>
            </div>
          </div>

          {/* {startCamera && (
            <div className='flex flex-col gap-y-4 items-center'>
              {scannedText && (
                <>
                  <p className='text-center text-sm text-gray-500'>
                    Scanned text: {scannedText}
                  </p>
                  <button
                    type='button'
                    className={classNames(
                      'flex mb-2 items-center w-fit gap-x-2 px-6 py-2 text-white rounded-md',
                      'bg-linear-to-b',
                      'from-sinbad-400 from-50% to-sinbad-500',
                      'hover:from-sinbad-500 hover:to-sinbad-600',
                      'dark:from-sinbad-800 dark:from-50% dark:to-sinbad-900',
                      'dark:hover:from-sinbad-700 dark:hover:to-sinbad-800',
                      isLoading
                        ? 'cursor-default'
                        : 'hover:bg-sinbad-500 active:bg-shark-700' +
                            ' dark:hover:bg-sinbad-700 dark:active:bg-shark-600'
                    )}
                    onClick={() => {
                      onLinkChange(scannedText)
                      setStartCamera(false)
                    }}
                  >
                    Use this link
                  </button>
                </>
              )}

              {cameraToUse && cameraList.length ? (
                <RadioGroup
                  name='camera'
                  defaultValue={cameraToUse?.id}
                  onValueChange={(value) => {
                    const camera =
                      cameraList.find((camera) => camera.id === value) || null
                    setCameraToUse(camera)
                    window.localStorage.setItem('camera', camera?.id || '')
                  }}
                  className='space-y-2'
                >
                  {cameraList.map((camera) => (
                    <div
                      key={camera.id}
                      className='flex items-center space-x-2'
                    >
                      <RadioGroupItem value={camera.id} id={camera.id} />
                      <Label htmlFor={camera.id} className='font-thin'>
                        {camera.label}
                      </Label>
                    </div>
                  ))}
                </RadioGroup>
              ) : null}

              <div
                id='scanner'
                className={classNames(
                  'h-auto w-full min-h-[35dvh] flex justify-center items-center border-8 rounded-lg',
                  scannedText
                    ? 'border-sinbad-400'
                    : 'border-shark-400 dark:border-shark-600'
                )}
              />
            </div>
          )} */}

          <div className='flex flex-col gap-y-2.5'>
            <label htmlFor='description' className='block font-medium'>
              Description
            </label>
            <textarea
              name='description'
              id='description'
              placeholder='Add your description for the link'
              value={description}
              className={classNames(
                'resize-none w-full h-24 px-3 py-2 rounded-md outline-solid outline-0 font-light',
                'bg-shark-50 dark:bg-shark-950 dark:focus:bg-shark-900',
                'border border-shark-300 focus:border-shark-400',
                'dark:border-shark-800 dark:focus:border-shark-600'
              )}
              onChange={(e) => onDescriptionChange(e.target.value)}
            />
          </div>

          <div className='flex justify-center'>
            <button
              type='submit'
              className={classNames(
                'flex items-center gap-x-2 px-6 py-2 text-white rounded-md cursor-pointer',
                'bg-linear-to-b',
                'from-sinbad-400 from-50% to-sinbad-500',
                'hover:from-sinbad-500 hover:to-sinbad-600',
                'dark:from-sinbad-800 dark:from-50% dark:to-sinbad-900',
                'dark:hover:from-sinbad-700 dark:hover:to-sinbad-800',
                isLoading
                  ? 'cursor-default'
                  : 'hover:bg-sinbad-500 active:bg-shark-700' +
                      ' dark:hover:bg-sinbad-700 dark:active:bg-shark-600'
              )}
              onClick={(e) => {
                e.preventDefault()
                onSaveClick()
              }}
            >
              {isLoading && (
                <div className='-ml-0.5'>
                  <RiLoader4Line className='animate-spin' size={20} />
                </div>
              )}
              Save link
            </button>
          </div>
        </form>

        <div className='absolute top-4 right-4 flex gap-x-4'>
          <FormIconButton
            icon='close'
            onClick={() => {
              if (startCamera) {
                codeScanRef.current?.stop().then(() => {
                  onCloseClick()
                })
              }
              onCloseClick()
            }}
            isLoading={isLoading}
          />
        </div>
      </div>

      {startCamera && (
        <ModalBackground
          className='z-10'
          onClick={(e) => {
            e.stopPropagation()
            setStartCamera(false)
          }}
        >
          <div
            className={classNames(
              'relative grow max-w-3xl rounded-lg px-4 lg:px-8 pt-10 pb-6',
              'bg-shark-50 dark:bg-shark-950',
              'shadow-xs dark:shadow-none shadow-shark-400'
            )}
            onClick={(e) => e.stopPropagation()}
          >
            <div className='flex flex-col gap-y-4 items-center'>
              <p className='text-center text-sm text-gray-500'>
                {scannedText ? (
                  `Scanned text: ${scannedText}`
                ) : (
                  <span>&nbsp;</span>
                )}
              </p>
              {scannedText ? (
                <button
                  type='button'
                  className={classNames(
                    'flex mb-2 items-center w-fit gap-x-2 px-6 py-2 text-white rounded-md',
                    'bg-linear-to-b',
                    'from-sinbad-400 from-50% to-sinbad-500',
                    'hover:from-sinbad-500 hover:to-sinbad-600',
                    'dark:from-sinbad-800 dark:from-50% dark:to-sinbad-900',
                    'dark:hover:from-sinbad-700 dark:hover:to-sinbad-800',
                    isLoading
                      ? 'cursor-default'
                      : 'hover:bg-sinbad-500 active:bg-shark-700' +
                          ' dark:hover:bg-sinbad-700 dark:active:bg-shark-600'
                  )}
                  onClick={() => {
                    onLinkChange(scannedText)
                    setStartCamera(false)
                  }}
                >
                  Use this link
                </button>
              ) : (
                <div className='h-10' />
              )}

              {cameraToUse && cameraList.length ? (
                <RadioGroup
                  name='camera'
                  defaultValue={cameraToUse?.id}
                  onValueChange={(value) => {
                    const camera =
                      cameraList.find((camera) => camera.id === value) || null
                    setCameraToUse(camera)
                    window.localStorage.setItem('camera', camera?.id || '')
                  }}
                  className='space-y-2'
                >
                  {cameraList.map((camera) => (
                    <div
                      key={camera.id}
                      className='flex items-center space-x-2'
                    >
                      <RadioGroupItem value={camera.id} id={camera.id} />
                      <Label htmlFor={camera.id} className='font-thin'>
                        {camera.label}
                      </Label>
                    </div>
                  ))}
                </RadioGroup>
              ) : null}

              <div
                id='scanner'
                className={classNames(
                  'h-auto w-full min-h-[35dvh] flex justify-center items-center border-8 rounded-lg',
                  scannedText
                    ? 'border-sinbad-400'
                    : 'border-shark-400 dark:border-shark-600'
                )}
              />
            </div>

            <div className='absolute top-4 right-4 flex gap-x-4'>
              <FormIconButton
                icon='close'
                onClick={() => {
                  setStartCamera(false)
                  // onCloseClick()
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
  const cleanedURL = url.split('?')[0]
  if (cleanedURL.includes('/ref=')) {
    return cleanedURL.split('/ref=')[0]
  }
  return cleanedURL
}
