import type React from 'react'
import { useEffect, useId, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { BsUpcScan } from 'react-icons/bs'
import { FaBroom } from 'react-icons/fa6'
import { RiErrorWarningFill, RiLoader4Line } from 'react-icons/ri'

import FormIconButton from '@/_components/LinkFormIconButton'
import ModalScanQR from '@/_components/ModalScanQR'
import { usePresence } from '@/_hooks/usePresence'
import { cn } from '@/_lib/utils'
import cleanTrackingParams from '@/_lib/utils/cleanUrl'
import isUrl from '@/_lib/utils/isUrl'

export const LINK_FORM_TITLE_ID = 'link-form-title'

// Spinners slow down rather than stop under reduced motion, so activity stays visible.
const spinner =
  'motion-safe:animate-spin motion-reduce:animate-[spin_6s_linear_infinite]'

const fieldClasses = cn(
  'w-full px-3 py-2 rounded-md font-light',
  'bg-shark-50 dark:bg-shark-950 dark:focus:bg-shark-900',
  // Borders keep at least 3:1 against the form background in both themes
  'border border-shark-500',
  'placeholder:text-shark-600 dark:placeholder:text-shark-300',
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-shark-950 dark:focus-visible:outline-shark-300',
  'aria-invalid:border-red-700 aria-invalid:bg-red-50 dark:aria-invalid:border-red-400 dark:aria-invalid:bg-red-950/40',
  'read-only:opacity-60 read-only:cursor-not-allowed',
)

function getLinkError(link: string) {
  if (isUrl(link)) return ''
  return link.trim()
    ? 'Enter a link starting with "https://", "http://" or "ftp://", for example https://example.com.'
    : 'Enter a link.'
}

export default function LinkForm({
  link,
  description,
  isLoading = false,
  isEdit,
  onLinkChange,
  onDescriptionChange,
  onCloseClick,
  onSaveClick,
}: {
  link: string
  description: string
  isLoading?: boolean
  isEdit?: boolean
  onLinkChange: (link: string) => void
  onDescriptionChange: (description: string) => void
  onCloseClick: () => void
  onSaveClick: () => void
}) {
  const [startCamera, setStartCamera] = useState(false)
  // The scanner stays rendered while its dialog fades out
  const [isScannerShown, onScannerExited, scannerInstance] = usePresence(
    startCamera || null,
  )
  // The link counts as committed once it was edited and left, set by a scan, or
  // submitted, so errors do not appear while the user is still typing.
  const [isLinkEdited, setIsLinkEdited] = useState(false)
  const [isLinkCommitted, setIsLinkCommitted] = useState(false)
  const [announcement, setAnnouncement] = useState('')
  const announceTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined)
  // Whether the current error was announced or read out by focus after a failed submit
  const isErrorAnnouncedRef = useRef(false)
  const linkInputRef = useRef<HTMLInputElement>(null)

  const errorId = useId()

  const isValidUrl = isUrl(link)
  const linkError = getLinkError(link)
  const showLinkError = isLinkCommitted && Boolean(linkError)

  // Clear a pending or spoken announcement once the error is fixed, so it is not
  // found later when reading the page.
  useEffect(() => {
    if (!showLinkError) {
      isErrorAnnouncedRef.current = false
      clearTimeout(announceTimerRef.current)
      setAnnouncement('')
    }
  }, [showLinkError])

  useEffect(() => () => clearTimeout(announceTimerRef.current), [])

  const title =
    isEdit !== undefined
      ? isEdit
        ? 'Edit link'
        : 'Add link'
      : link
        ? 'Edit link'
        : 'Add link'

  const actionButtonClasses = cn(
    'opacity-80 flex items-center justify-center rounded-sm min-w-[42px] shrink-0',
    'shadow-xs shadow-shark-600 dark:shadow-none',
    // A transparent border becomes visible in forced colors mode, which
    // would otherwise leave the button without an edge
    'bg-white dark:bg-shark-900 border border-transparent dark:border-shark-500',
    'cursor-pointer enabled:hover:opacity-100 enabled:active:bg-shark-50',
    'dark:enabled:hover:bg-shark-800 dark:enabled:active:bg-shark-400',
    'disabled:cursor-not-allowed disabled:opacity-40',
  )

  const announceLinkError = (error: string) => {
    if (!error || isErrorAnnouncedRef.current) return
    isErrorAnnouncedRef.current = true
    // Wait until the screen reader has announced the control that receives focus next
    clearTimeout(announceTimerRef.current)
    setAnnouncement('')
    announceTimerRef.current = setTimeout(
      () => setAnnouncement(`Link: Error: ${error}`),
      500,
    )
  }

  const handleLinkBlur = () => {
    if (!isLinkEdited) return
    setIsLinkCommitted(true)
    announceLinkError(linkError)
  }

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (isLoading) return
    if (!isValidUrl) {
      const input = linkInputRef.current
      // Pressing Enter in the field fires no new focus event, so announce instead
      if (input && document.activeElement === input) {
        isErrorAnnouncedRef.current = false
        setIsLinkCommitted(true)
        announceLinkError(linkError)
        return
      }
      // Focus on the field reads its error through aria-describedby, so drop a
      // pending blur announcement that would repeat it
      clearTimeout(announceTimerRef.current)
      setAnnouncement('')
      isErrorAnnouncedRef.current = true
      // Commit aria-invalid and aria-describedby before focus lands
      flushSync(() => setIsLinkCommitted(true))
      input?.focus()
      return
    }
    onSaveClick()
  }

  return (
    <>
      <div
        className={cn(
          'relative grow max-w-3xl rounded-lg px-4 lg:px-8 pt-10 pb-6',
          'bg-shark-50 dark:bg-shark-950',
          'shadow-xs dark:shadow-none shadow-shark-400',
        )}
      >
        {/* Names the surrounding <dialog> (see ModalBackground) */}
        <h1 id={LINK_FORM_TITLE_ID} className="sr-only">
          {title}
        </h1>

        <form
          noValidate
          className="grid grid-cols-[1fr_auto] gap-x-4"
          onSubmit={handleSubmit}
        >
          <label htmlFor="link" className="col-span-2 font-medium mb-2.5">
            Link{' '}
            <span
              aria-hidden="true"
              className="font-normal text-shark-600 dark:text-shark-400"
            >
              (required)
            </span>
          </label>

          <input
            ref={linkInputRef}
            type="url"
            name="link"
            id="link"
            placeholder="Your link here"
            maxLength={2048}
            required
            value={link}
            // Read-only rather than disabled keeps focus here if saving fails
            readOnly={isLoading}
            spellCheck={false}
            autoCorrect="off"
            autoCapitalize="none"
            enterKeyHint="done"
            aria-invalid={showLinkError}
            aria-describedby={showLinkError ? errorId : undefined}
            data-autofocus
            className={cn(fieldClasses, 'col-start-1 col-end-2')}
            onChange={(e) => {
              setIsLinkEdited(true)
              onLinkChange(e.target.value)
            }}
            onBlur={handleLinkBlur}
          />

          {/* Follows the link field in the DOM so the tab order matches the layout */}
          <div className="col-start-2 flex gap-x-4">
            {isValidUrl && (
              <button
                className={actionButtonClasses}
                type="button"
                disabled={isLoading}
                onClick={() => {
                  onLinkChange(cleanTrackingParams(link))
                }}
                title="Clean up the link"
                aria-label="Clean up the link"
              >
                <FaBroom
                  aria-hidden="true"
                  size={18}
                  className="text-black dark:text-shark-50"
                />
              </button>
            )}

            <button
              className={actionButtonClasses}
              type="button"
              disabled={isLoading}
              onClick={() => {
                setStartCamera(true)
              }}
              title="Scan link (camera / image)"
              aria-label="Scan link (camera / image)"
            >
              <BsUpcScan
                aria-hidden="true"
                size={18}
                className="text-black dark:text-shark-50"
              />
            </button>
          </div>

          {/* Space stays reserved so a blur-time error does not move the Save
              button between mousedown and mouseup and lose the click */}
          <div className="col-span-2 min-h-11 pt-1 text-sm">
            {showLinkError && (
              <p
                id={errorId}
                className="flex items-start gap-x-1 text-red-700 dark:text-red-400"
              >
                <RiErrorWarningFill
                  role="img"
                  aria-label="Error"
                  size={16}
                  className="shrink-0 mt-0.5"
                />
                {linkError}
              </p>
            )}
          </div>

          <label
            htmlFor="description"
            className="col-span-2 font-medium mt-1 mb-2.5"
          >
            Description
          </label>

          <textarea
            name="description"
            id="description"
            placeholder="Add your description for the link"
            maxLength={512}
            value={description}
            readOnly={isLoading}
            className={cn(fieldClasses, 'col-span-2 resize-y h-24 min-h-24')}
            onChange={(e) => onDescriptionChange(e.target.value)}
          />

          <div className="col-span-2 flex justify-center mt-5">
            <button
              type="submit"
              // aria-disabled rather than disabled keeps focus on the button if
              // saving fails; handleSubmit ignores submissions while loading
              aria-disabled={isLoading || undefined}
              className={cn(
                'flex items-center gap-x-2 px-6 py-2 text-white rounded-md',
                // A transparent border becomes visible in forced colors mode, which
                // drops gradients and would leave the button without an edge
                'border border-transparent',
                // Every stop keeps white text at 4.5:1 or more
                'bg-linear-to-b',
                'from-sinbad-600 from-50% to-sinbad-700',
                'not-aria-disabled:hover:from-sinbad-700 not-aria-disabled:hover:to-sinbad-800',
                'not-aria-disabled:active:from-sinbad-800 not-aria-disabled:active:to-sinbad-900',
                'dark:from-sinbad-800 dark:from-50% dark:to-sinbad-900',
                'dark:not-aria-disabled:hover:from-sinbad-700 dark:not-aria-disabled:hover:to-sinbad-800',
                'dark:not-aria-disabled:active:from-sinbad-600 dark:not-aria-disabled:active:to-sinbad-700',
                'cursor-pointer aria-disabled:cursor-not-allowed aria-disabled:opacity-50 aria-disabled:grayscale-[0.2]',
              )}
            >
              {isLoading && (
                <RiLoader4Line
                  aria-hidden="true"
                  className={cn(spinner, '-ml-0.5 shrink-0')}
                  size={20}
                />
              )}
              Save link
            </button>
          </div>

          {/* Indeterminate progress exposes the busy state without a noisy live region */}
          {isLoading && (
            <progress aria-label="Saving link" className="sr-only" />
          )}

          {/* Announces an error that appears when the user leaves the link field */}
          <div aria-live="polite" className="sr-only">
            {announcement}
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

      {isScannerShown && (
        <ModalScanQR
          // Remounts on reopen, so a scanner reopened while fading out starts fresh
          key={scannerInstance}
          open={startCamera}
          isLoading={isLoading}
          onClose={() => setStartCamera(false)}
          onExited={onScannerExited}
          onScanSuccess={(scannedText) => {
            onLinkChange(scannedText)
            setIsLinkEdited(true)
            setIsLinkCommitted(true)
            setStartCamera(false)
            if (!isUrl(scannedText)) {
              isErrorAnnouncedRef.current = false
              announceLinkError(getLinkError(scannedText))
            }
          }}
        />
      )}
    </>
  )
}
