import classNames from 'classnames'
import { Html5Qrcode } from 'html5-qrcode'
import {
  Dispatch,
  SetStateAction,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'

import { Label } from '@/_components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/_components/ui/radio-group'
import ModalBackground from '@/_components/ModalBackground'

export default function LinkFormCodeScanner({
  cameraList,
  cameraToUse,
  isLoading = false,
  onClose,
  onLinkChange,
  scannedText,
  setCameraToUse,
  setStartCamera,
  startCamera,
}: {
  cameraList: {
    id: string
    label: string
  }[]
  cameraToUse: {
    id: string
    label: string
  } | null
  isLoading: boolean
  onClose: () => void
  onLinkChange: (link: string) => void
  scannedText: string
  setCameraToUse: Dispatch<
    SetStateAction<{
      id: string
      label: string
    } | null>
  >
  setStartCamera: Dispatch<SetStateAction<boolean>>
  startCamera: boolean
}) {
  return (
    <ModalBackground onClick={onClose}>
      {startCamera && (
        <div
          className={classNames(
            'grow flex flex-col gap-y-6 max-w-3xl rounded-lg px-4 lg:px-8 pt-8 pb-6',
            'bg-white dark:bg-shark-950',
            'shadow-xs shadow-shark-400 dark:shadow-none'
          )}
          onClick={(e) => e.stopPropagation()}
        >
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
                  <div key={camera.id} className='flex items-center space-x-2'>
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
        </div>
      )}
    </ModalBackground>
  )
}
