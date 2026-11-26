import { useEffect, useId, useRef, useState } from 'react'
import { FiExternalLink } from 'react-icons/fi'
import IconButton from '@/_components/LinkIconButton'
import { copyText } from '@/_lib/clipboard'
import { cn } from '@/_lib/utils'

import type LinkType from '@/_types/Link'

type CopyState = 'idle' | 'copied' | 'failed'

const COPY_MESSAGES: Record<CopyState, string> = {
  idle: '',
  copied: 'Copied',
  failed: 'Copy failed',
}

const COPY_FEEDBACK_MS = 2000
// Outlasts the bubble's 150ms opacity transition
const COPY_FADE_MS = 200

const LINK_FOCUS_CLASSES =
  'rounded-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-shark-950 dark:focus-visible:outline-shark-300'

// VoiceOver skips a message identical to the previous one from the same live
// region, so a repeated message gets an unspoken no-break space appended
let lastCopyMessage = ''

export default function LinkListItem({
  item,
  onEdit,
  onDelete,
  onShowQR,
}: {
  item: LinkType
  onEdit: () => void
  onDelete: () => void
  onShowQR: () => void
}) {
  const [copyState, setCopyState] = useState<CopyState>('idle')
  const [copyMessage, setCopyMessage] = useState('')
  const copyTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const copyFrame = useRef<number>(undefined)
  const isMounted = useRef(true)

  const id = useId()
  const linkTextId = `${id}-link`
  const descriptionId = `${id}-description`
  // Tells which link the action buttons act on, since every item repeats them
  const actionTargetId = item.link
    ? linkTextId
    : item.description
      ? descriptionId
      : undefined

  useEffect(() => {
    isMounted.current = true
    return () => {
      isMounted.current = false
      clearTimeout(copyTimer.current)
      if (copyFrame.current !== undefined) {
        cancelAnimationFrame(copyFrame.current)
      }
    }
  }, [])

  return (
    <li>
      <article
        className={cn(
          // Round the children instead of clipping the article, so the copy
          // bubble above the button is not cut off
          'linkListItem block rounded-lg',
          '[&>*:first-child]:rounded-t-lg [&>*:last-child]:rounded-b-lg',
          'shadow-xs shadow-shark-400 dark:shadow-none',
        )}
      >
        <div
          className={cn(
            'link flex flex-col gap-y-4 p-4',
            'bg-linear-to-b dark:bg-sinbad-800',
            'from-sinbad-200 from-50% to-sinbad-300',
            'dark:bg-linear-to-b dark:from-sinbad-800 dark:from-50% dark:to-sinbad-900',
          )}
        >
          <div className="flex items-center justify-between">
            {/* Keeps the link centered between the edge and the actions */}
            <div />

            {item.link && (
              <div className="mx-4 pt-0.5 hidden sm:block font-light">
                {item.isLink ? (
                  <a
                    href={item.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(
                      'group break-all hover:text-black dark:hover:text-white',
                      LINK_FOCUS_CLASSES,
                    )}
                  >
                    <span id={linkTextId} className="group-hover:underline">
                      {item.link}
                    </span>
                    <span className="sr-only"> (opens in a new tab)</span>
                    <FiExternalLink
                      aria-hidden="true"
                      className={cn(
                        'inline-block mb-0.75 ml-1 text-shark-900 dark:text-shark-100',
                        'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100',
                      )}
                      size={14}
                    />
                  </a>
                ) : (
                  <span id={linkTextId} className="break-all">
                    {item.link}
                  </span>
                )}
              </div>
            )}

            <div className="flex gap-x-4">
              {item.link && (
                <IconButton
                  icon="qr"
                  label="Show QR code"
                  describedBy={actionTargetId}
                  onClick={onShowQR}
                />
              )}

              {item.link && (
                <span className="relative flex">
                  <IconButton
                    icon={copyState === 'copied' ? 'success' : 'copy'}
                    label="Copy link"
                    describedBy={actionTargetId}
                    onClick={() => handleCopy(item.link)}
                  />
                  {/* The visible bubble is also the live region, kept outside
                      the button because a button's children are presentational */}
                  <span
                    role="status"
                    className={cn(
                      'absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 pointer-events-none',
                      'whitespace-nowrap rounded-sm px-2 py-0.5 text-xs',
                      'border border-transparent bg-shark-900 text-white dark:bg-shark-100 dark:text-shark-900',
                      'transition-opacity',
                      copyState === 'idle' ? 'opacity-0' : 'opacity-100',
                    )}
                  >
                    {copyMessage}
                  </span>
                </span>
              )}

              <IconButton
                icon="edit"
                label="Edit link"
                describedBy={actionTargetId}
                onClick={onEdit}
              />
              <IconButton
                icon="delete"
                label="Delete link"
                describedBy={actionTargetId}
                onClick={onDelete}
              />
            </div>
          </div>

          {/* Mobile */}
          {item.link && (
            <div className="flex items-center justify-center sm:hidden font-light">
              {item.isLink ? (
                <p className="break-normal text-center">
                  <a
                    href={item.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(
                      'underline break-all inline mr-1.5',
                      LINK_FOCUS_CLASSES,
                    )}
                  >
                    {item.link}
                    <span className="sr-only"> (opens in a new tab)</span>
                    <FiExternalLink
                      aria-hidden="true"
                      className="inline-block text-shark-900 dark:text-shark-100 mb-0.75 ml-1"
                      size={14}
                    />
                  </a>
                </p>
              ) : (
                <span className="break-all">{item.link}</span>
              )}
            </div>
          )}
        </div>

        {item.description && (
          <p
            id={descriptionId}
            className={cn(
              'description px-4 py-3 min-h-14 font-light',
              'bg-linear-to-b from-shark-100 from-50% to-shark-200',
              'dark:bg-linear-to-b dark:from-shark-800 dark:from-50% dark:to-shark-900',
            )}
          >
            {item.description}
          </p>
        )}
      </article>
    </li>
  )

  async function handleCopy(text: string) {
    const ok = await copyText(text)
    // The item can be deleted while the copy is pending
    if (!isMounted.current) return
    reportCopy(ok ? 'copied' : 'failed')
  }

  function reportCopy(state: CopyState) {
    // Restart the feedback on repeat clicks instead of stacking timers
    clearTimeout(copyTimer.current)
    if (copyFrame.current !== undefined) {
      cancelAnimationFrame(copyFrame.current)
    }

    let message = COPY_MESSAGES[state]
    if (message === lastCopyMessage) message += '\u00A0'
    lastCopyMessage = message

    setCopyState(state)
    // Empty the region first so the next message is announced as a change
    setCopyMessage('')
    copyFrame.current = requestAnimationFrame(() => {
      copyFrame.current = undefined
      setCopyMessage(message)
    })

    copyTimer.current = setTimeout(() => {
      setCopyState('idle')
      // Clear the text once the bubble has faded out, so no empty bubble is
      // shown and no stale message is left for screen reader browse mode
      copyTimer.current = setTimeout(() => setCopyMessage(''), COPY_FADE_MS)
    }, COPY_FEEDBACK_MS)
  }
}
