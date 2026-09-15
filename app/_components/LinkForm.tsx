import { useState } from 'react'
import { BsUpcScan } from 'react-icons/bs'
import { FaBroom } from 'react-icons/fa6'
import { RiLoader4Line } from 'react-icons/ri'

import FormIconButton from '@/_components/LinkFormIconButton'
import ModalScanQR from '@/_components/ModalScanQR'
import { cn } from '@/_lib/utils'
import isUrl from '@/_lib/utils/isUrl'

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

  return (
    <>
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
        aria-label={link ? 'Edit link' : 'Add link'}
      >
        <form className="grid grid-cols-[1fr_auto] gap-x-4">
          <label htmlFor="link" className="col-span-2 font-medium mb-2.5">
            Link
          </label>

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
              'col-start-1 col-end-2 w-full px-3 py-2 rounded-md outline-solid outline-0 font-light',
              'bg-shark-50 dark:bg-shark-950 dark:focus:bg-shark-900',
              'border border-shark-300 focus:border-shark-400',
              'dark:border-shark-800 dark:focus:border-shark-600',
            )}
            onChange={(e) => onLinkChange(e.target.value)}
          />

          <label
            htmlFor="description"
            className="col-span-2 font-medium mt-5 mb-2.5"
          >
            Description
          </label>

          <textarea
            name="description"
            id="description"
            placeholder="Add your description for the link"
            maxLength={512}
            value={description}
            className={cn(
              'col-span-2 resize-none w-full h-24 px-3 py-2 rounded-md outline-solid outline-0 font-light',
              'bg-shark-50 dark:bg-shark-950 dark:focus:bg-shark-900',
              'border border-shark-300 focus:border-shark-400',
              'dark:border-shark-800 dark:focus:border-shark-600',
            )}
            onChange={(e) => onDescriptionChange(e.target.value)}
          />

          <div className="col-start-2 row-start-2 flex gap-x-4">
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
                <FaBroom size={18} className="text-black dark:text-shark-50" />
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
              }}
              title={'Scan link (camera / image)'}
            >
              <BsUpcScan size={18} className="text-black dark:text-shark-50" />
            </button>
          </div>

          <div className="col-span-2 flex justify-center mt-5">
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
        <ModalScanQR
          isLoading={isLoading}
          onClose={() => setStartCamera(false)}
          onScanSuccess={(scannedText) => {
            onLinkChange(scannedText)
            setStartCamera(false)
          }}
        />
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
