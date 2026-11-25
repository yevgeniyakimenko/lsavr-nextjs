'use client'

import { useEffect, useRef, useState } from 'react'
import { FaCheck, FaCopy, FaTimes } from 'react-icons/fa'
import { TabsContent } from '@/_components/ui/tabs'
import { LSAVR_DEVICE_ID } from '@/_lib/constants'
import { cn } from '@/_lib/utils'

export interface FaqAppleShareProps {
  deviceId?: string
  value?: string
}

/**
 * Last-resort copy for non-secure contexts (plain HTTP on the local LAN),
 * where `navigator.clipboard` is unavailable. Must run synchronously inside
 * the click handler.
 */
function legacyCopy(text: string): boolean {
  const previousFocus = document.activeElement as HTMLElement | null
  const field = Object.assign(document.createElement('textarea'), {
    value: text,
  })
  field.setAttribute('readonly', '')
  field.style.cssText = 'position:fixed;inset-block-start:0;opacity:0'
  document.body.append(field)
  field.select()
  try {
    return document.execCommand('copy')
  } finally {
    field.remove()
    // Selecting the temporary field moves focus; restore it to the button.
    previousFocus?.focus({ preventScroll: true })
  }
}

async function copyText(text: string): Promise<boolean> {
  if (!navigator.clipboard?.writeText) return legacyCopy(text)
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return legacyCopy(text)
  }
}

// VoiceOver skips a message identical to the previous one from the same
// region; a trailing no-break space makes a repeat announceable.
let lastMessage = ''

interface CopyButtonProps {
  text: string
  label: string
  /** Visually hidden suffix that disambiguates buttons sharing a visible label. */
  context?: string
  variant?: 'primary' | 'secondary'
  disabled?: boolean
  className?: string
}

function CopyButton({
  text,
  label,
  context,
  variant = 'secondary',
  disabled = false,
  className,
}: CopyButtonProps) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle')
  const [message, setMessage] = useState('')
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => () => clearTimeout(timer.current), [])

  const handleClick = async () => {
    if (!text) return
    const ok = await copyText(text)
    clearTimeout(timer.current)
    let next = ok ? 'Copied' : 'Copy failed'
    if (next === lastMessage) next += '\u00A0'
    lastMessage = next
    setState(ok ? 'copied' : 'failed')
    setMessage(next)
    timer.current = setTimeout(() => {
      setState('idle')
      setMessage('')
    }, 2000)
  }

  const Icon =
    state === 'copied' ? FaCheck : state === 'failed' ? FaTimes : FaCopy

  return (
    <span className={cn('inline-flex items-center gap-2 shrink-0', className)}>
      <button
        type="button"
        disabled={disabled}
        onClick={handleClick}
        className={cn(
          'min-h-6 min-w-6 px-3 py-1.5 rounded font-medium text-xs inline-flex items-center gap-1 cursor-pointer',
          'disabled:opacity-50 disabled:cursor-not-allowed',
          variant === 'primary'
            ? 'bg-sinbad-500 hover:bg-sinbad-600 text-white'
            : 'bg-shark-200 dark:bg-shark-800 hover:bg-shark-300 dark:hover:bg-shark-700 text-shark-900 dark:text-shark-100 disabled:hover:bg-shark-200 dark:disabled:hover:bg-shark-800',
        )}
      >
        <Icon aria-hidden="true" />
        <span>
          {label}
          {context && <span className="sr-only"> {context}</span>}
        </span>
      </button>
      {/* Live region sits outside the button: a button's children are presentational. */}
      <span
        role="status"
        className={cn(
          'min-w-[5.5em] text-[11px] font-medium transition-opacity motion-reduce:transition-none',
          state === 'failed'
            ? 'text-red-600 dark:text-red-400'
            : 'text-shark-600 dark:text-shark-400',
          message ? 'opacity-100' : 'opacity-0',
        )}
      >
        {message}
      </span>
    </span>
  )
}

export function FaqAppleShare({
  deviceId: propDeviceId,
  value = 'apple-share',
}: FaqAppleShareProps) {
  const [localDeviceId, setLocalDeviceId] = useState<string>('')
  const [currentOrigin, setCurrentOrigin] = useState<string>(
    'https://your-domain.com',
  )

  useEffect(() => {
    setCurrentOrigin(window.location.origin)
    try {
      const storedId = localStorage.getItem(LSAVR_DEVICE_ID)
      if (storedId) setLocalDeviceId(storedId)
    } catch {
      // Storage can be unavailable (private mode, blocked site data).
    }
  }, [])

  const deviceId = propDeviceId || localDeviceId
  const shareUrlTemplate = `${currentOrigin}/?url=`
  const apiUrl = `${currentOrigin}/api/link`
  const jsonPayloadExample = JSON.stringify(
    { link: '[Shortcut Input]' },
    null,
    2,
  )

  return (
    <TabsContent value={value}>
      <div>
        <h3 className="text-base font-semibold text-shark-900 dark:text-shark-100 mb-1">
          Share to LSavr on your iPhone, iPad, or Mac
        </h3>
        <p>
          Unlike Android, Apple operating systems do not support the Web Share
          Target API for web apps. To share links directly from Safari, Twitter,
          or YouTube into LSavr, use the free <strong>Apple Shortcuts</strong>{' '}
          app.
        </p>
      </div>

      <section className="p-4 rounded-lg bg-shark-100 dark:bg-shark-900 border border-shark-200 dark:border-shark-800 space-y-3">
        <h4 className="font-semibold text-shark-900 dark:text-shark-100">
          Option 1: Quick Interactive Save (Recommended)
        </h4>
        <ol className="list-decimal list-inside space-y-2 text-xs">
          <li>
            Open the <strong>Shortcuts</strong> app on your iPhone, iPad, or Mac
            and tap or click <strong>+</strong>.
          </li>
          <li>
            Tap or click the (i) info button (at the bottom on iOS, or in the
            right sidebar on Mac) and enable{' '}
            <strong>&ldquo;Show in Share Sheet&rdquo;</strong> (accept URLs, Web
            Pages, and Text).
          </li>
          <li>
            Add the <strong>&ldquo;URL Encode&rdquo;</strong> action on{' '}
            <code>[Shortcut Input]</code> so links with parameters (e.g. YouTube
            timestamps) are preserved.
          </li>
          <li>
            Add the <strong>&ldquo;Open URLs&rdquo;</strong> action.
          </li>
          <li>
            Set the URL to:
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <code className="p-2 rounded bg-white dark:bg-shark-950 font-mono text-[11px] text-sinbad-600 dark:text-sinbad-400 break-all flex-1 border border-shark-300 dark:border-shark-800">
                {shareUrlTemplate}[URL Encoded Text]
              </code>
              <CopyButton
                text={shareUrlTemplate}
                label="Copy URL"
                context="for the Open URLs action"
                variant="primary"
              />
            </div>
          </li>
        </ol>
        <p className="text-xs text-shark-500 italic">
          Whenever you share from Safari or any app and select this shortcut,
          LSavr will open with the link pre-filled and ready to save!
        </p>
      </section>

      <section className="p-4 rounded-lg bg-shark-100 dark:bg-shark-900 border border-shark-200 dark:border-shark-800 space-y-3">
        <h4 className="font-semibold text-shark-900 dark:text-shark-100">
          Option 2: Instant Background Save (Advanced)
        </h4>
        <p className="text-xs">
          Save instantly in the background without opening the browser. In
          Shortcuts, add the <strong>&ldquo;Get Contents of URL&rdquo;</strong>{' '}
          action:
        </p>
        <ul className="list-disc list-inside space-y-1.5 text-xs text-shark-600 dark:text-shark-400">
          <li>
            <div className="inline-flex items-center gap-2 flex-wrap">
              <span>
                <strong>URL:</strong> <code>{apiUrl}</code>
              </span>
              <CopyButton
                text={apiUrl}
                label="Copy URL"
                context="for the Get Contents of URL action"
              />
            </div>
          </li>
          <li>
            <strong>Method:</strong> <code>POST</code>
          </li>
          <li>
            <strong>Headers (add two):</strong>
            <ul className="list-disc list-inside ml-4 mt-1 space-y-1">
              <li>
                Header 1: Key <code>Content-Type</code> &rarr; Value{' '}
                <code>application/json</code>
              </li>
              <li>
                Header 2: Key <code>x-device-id</code> &rarr; Value{' '}
                <code>{deviceId || '[Your Device ID]'}</code>
              </li>
            </ul>
          </li>
        </ul>

        <div className="space-y-1">
          <span className="text-[11px] font-medium text-shark-600 dark:text-shark-400">
            Your Device ID:
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <code className="p-2 rounded bg-white dark:bg-shark-950 font-mono text-[11px] text-shark-800 dark:text-shark-200 break-all flex-1 border border-shark-300 dark:border-shark-800">
              {deviceId || 'Loading device ID...'}
            </code>
            <CopyButton text={deviceId} label="Copy ID" disabled={!deviceId} />
          </div>
        </div>

        <div className="space-y-1">
          <span className="text-[11px] font-medium text-shark-600 dark:text-shark-400">
            Request Body (JSON):
          </span>
          <div className="flex flex-wrap items-start gap-2">
            {/* Wraps instead of scrolling, so it never needs to be a focusable scroll region. */}
            <pre className="p-2 rounded bg-white dark:bg-shark-950 font-mono text-[11px] text-shark-800 dark:text-shark-200 flex-1 border border-shark-300 dark:border-shark-800 whitespace-pre-wrap break-all">
              <code>{jsonPayloadExample}</code>
            </pre>
            <CopyButton text='{"link":"[Shortcut Input]"}' label="Copy JSON" />
          </div>
        </div>
      </section>
    </TabsContent>
  )
}

export default FaqAppleShare
