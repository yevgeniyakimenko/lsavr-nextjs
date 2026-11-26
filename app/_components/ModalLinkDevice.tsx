'use client'

import axios from 'axios'
import { type FormEvent, useEffect, useId, useRef, useState } from 'react'
import { BsUpcScan } from 'react-icons/bs'
import { IoClose } from 'react-icons/io5'
import {
  RiCheckLine,
  RiDeviceLine,
  RiErrorWarningFill,
  RiLoader4Line,
  RiQrCodeLine,
  RiShieldCheckLine,
} from 'react-icons/ri'
import QRCode from 'react-qr-code'
import ModalScanQR from '@/_components/ModalScanQR'
import { usePresence } from '@/_hooks/usePresence'
import { MAX_LINKS } from '@/_lib/constants'
import { cn } from '@/_lib/utils'
import { getApiConfig } from '@/_lib/utils/api'
import {
  buildPairingUrl,
  formatPairingCode,
  matchesCodeEnding,
  PAIRING_CHECK_LENGTH,
  PAIRING_POLL_INTERVAL_MS,
  parsePairingInput,
} from '@/_lib/utils/pairing'

export const LINK_DEVICE_TITLE_ID = 'link-device-title'

export type LinkDeviceView = 'choose' | 'show' | 'approve'

// Spinners slow down rather than stop under reduced motion, so activity stays visible.
const spinner =
  'motion-safe:animate-spin motion-reduce:animate-[spin_6s_linear_infinite]'

// Polling continues this long past the countdown, so an approval made in the
// last seconds (or a slightly fast clock) is not missed; the server decides
const EXPIRY_GRACE_MS = 10_000

const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-shark-950 dark:focus-visible:outline-shark-300'

// Busy buttons use aria-disabled, so they keep focus while a request runs
const primaryButton = cn(
  'px-6 py-2 text-white rounded-md sm:min-w-36 flex flex-row gap-1.5 items-center justify-center',
  // A transparent border becomes visible in forced colors mode, which drops
  // gradients and would leave the button without an edge
  'border border-transparent',
  'bg-linear-to-b from-sinbad-600 from-50% to-sinbad-700',
  'not-aria-disabled:hover:from-sinbad-700 not-aria-disabled:hover:to-sinbad-800',
  'not-aria-disabled:active:from-sinbad-800 not-aria-disabled:active:to-sinbad-900',
  'dark:from-sinbad-800 dark:from-50% dark:to-sinbad-900',
  'dark:not-aria-disabled:hover:from-sinbad-700 dark:not-aria-disabled:hover:to-sinbad-800',
  'dark:not-aria-disabled:active:from-sinbad-600 dark:not-aria-disabled:active:to-sinbad-700',
  'cursor-pointer aria-disabled:opacity-50 aria-disabled:cursor-not-allowed',
  focusRing,
)

const secondaryButton = cn(
  'px-6 py-2 rounded-md border sm:min-w-36 flex flex-row gap-1.5 items-center justify-center',
  'border-shark-300 not-aria-disabled:hover:border-shark-500 not-aria-disabled:active:border-shark-600',
  'dark:border-shark-700 dark:not-aria-disabled:hover:border-shark-500 dark:not-aria-disabled:active:border-shark-400',
  'cursor-pointer aria-disabled:opacity-50 aria-disabled:cursor-not-allowed',
  focusRing,
)

const choiceButton = cn(
  'flex items-start gap-3 w-full p-4 rounded-lg text-left cursor-pointer',
  'bg-white dark:bg-shark-900 border border-shark-200 dark:border-shark-800',
  'hover:border-sinbad-500 dark:hover:border-sinbad-600',
  focusRing,
)

const fieldClasses = cn(
  'w-full px-3 py-2 rounded-md font-mono text-lg tracking-widest uppercase',
  'bg-white dark:bg-shark-900 border border-shark-500',
  'placeholder:text-shark-500 dark:placeholder:text-shark-400',
  focusRing,
  'aria-invalid:border-red-700 dark:aria-invalid:border-red-400',
)

const plural = (n: number) => `${n} ${n === 1 ? 'link' : 'links'}`

/** Screen readers read the code symbol by symbol */
function SpokenCode({ code }: { code: string }) {
  return (
    <>
      <span aria-hidden="true">{code}</span>
      <span className="sr-only">{code.split('').join(' ')}</span>
    </>
  )
}

/**
 * The dialog focuses its [data-autofocus] control only when it opens, so each
 * step does the same when it replaces the previous one (and its focus).
 */
function useStepFocus<T extends HTMLElement>(step: unknown) {
  const ref = useRef<T>(null)
  // biome-ignore lint/correctness/useExhaustiveDependencies: refocus on each step
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus()
  }, [step])
  return ref
}

function getErrorMessage(error: unknown, fallback: string) {
  if (axios.isAxiosError(error) && error.response?.data?.error) {
    return error.response.data.error as string
  }
  return fallback
}

const isNotFound = (error: unknown) =>
  axios.isAxiosError(error) && error.response?.status === 404

/** Withdraws a request; keepalive lets it finish while the page unloads */
function cancelPairing(token: string) {
  fetch('/api/pair/claim', {
    method: 'POST',
    keepalive: true,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ token, action: 'cancel' }),
  }).catch(() => {})
}

function ErrorMessage({ id, children }: { id?: string; children: string }) {
  return (
    <p
      id={id}
      className="flex items-start gap-1.5 text-sm text-red-700 dark:text-red-400"
    >
      <RiErrorWarningFill aria-hidden="true" className="shrink-0 mt-0.5" />
      <span>{children}</span>
    </p>
  )
}

/** A finished step: the result, read out with the Done button that gets focus */
function DoneStep({
  stepRef,
  title,
  children,
  onDone,
}: {
  stepRef: React.Ref<HTMLDivElement>
  title: string
  children: React.ReactNode
  onDone: () => void
}) {
  const resultId = useId()
  return (
    <div ref={stepRef} className="flex flex-col items-center gap-4 text-center">
      <RiCheckLine aria-hidden="true" className="text-4xl text-sinbad-500" />
      <div id={resultId} className="flex flex-col gap-2">
        <p className="font-semibold">{title}</p>
        <p className="text-sm">{children}</p>
      </div>
      <button
        type="button"
        data-autofocus
        aria-describedby={resultId}
        className={primaryButton}
        onClick={onDone}
      >
        Done
      </button>
    </div>
  )
}

export default function ModalLinkDevice({
  initialView = 'choose',
  initialCode,
  canApprove,
  linkCount,
  onLinked,
  onClose,
}: {
  initialView?: LinkDeviceView
  /** A code from a pairing link; opens at the approval question */
  initialCode?: string
  /** False until this browser has a device ID (its list has loaded) */
  canApprove: boolean
  /** Links in this browser's current list */
  linkCount: number
  /** Called on the new device with the ID it now shares */
  onLinked: (deviceId: string) => Promise<void>
  onClose: () => void
}) {
  const [view, setView] = useState<LinkDeviceView>(
    initialCode ? 'approve' : initialView,
  )

  return (
    <div
      className={cn(
        'relative grow max-w-xl rounded-lg p-6 lg:p-8',
        'bg-shark-50 dark:bg-shark-950',
        'shadow-lg dark:shadow-none shadow-shark-950',
        'text-shark-900 dark:text-shark-100',
        'border border-shark-200 dark:border-shark-800',
      )}
    >
      <div className="flex items-center justify-between gap-2 mb-5">
        <div className="flex items-center gap-2">
          <RiDeviceLine
            aria-hidden="true"
            className="text-2xl text-sinbad-500 shrink-0"
          />
          <h1
            id={LINK_DEVICE_TITLE_ID}
            className="text-xl font-semibold text-balance"
          >
            Link a device
          </h1>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className={cn(
            'inline-flex shrink-0 items-center justify-center p-1 rounded-md cursor-pointer',
            'pointer-coarse:min-w-11 pointer-coarse:min-h-11',
            'text-shark-500 hover:text-shark-900 dark:hover:text-shark-100',
            focusRing,
          )}
        >
          <IoClose aria-hidden="true" size={20} />
        </button>
      </div>

      {view === 'choose' && (
        <ChooseView
          onShowCode={() => setView('show')}
          onApprove={() => setView('approve')}
        />
      )}
      {view === 'show' && (
        <ShowCodeView
          linkCount={linkCount}
          onLinked={onLinked}
          onDone={onClose}
        />
      )}
      {view === 'approve' && (
        <ApproveView
          initialCode={initialCode}
          canApprove={canApprove}
          linkCount={linkCount}
          onDone={onClose}
        />
      )}
    </div>
  )
}

function ChooseView({
  onShowCode,
  onApprove,
}: {
  onShowCode: () => void
  onApprove: () => void
}) {
  const ref = useStepFocus<HTMLDivElement>('choose')
  return (
    <div ref={ref} className="flex flex-col gap-4">
      <p className="text-sm">
        Linked devices share one list of links. Start on the device that should
        get the list.
      </p>
      <button
        type="button"
        data-autofocus
        className={choiceButton}
        onClick={onShowCode}
      >
        <RiQrCodeLine
          aria-hidden="true"
          className="text-2xl text-sinbad-500 shrink-0"
        />
        <span>
          <span className="block font-semibold">This is the new device</span>
          <span className="block text-sm text-shark-600 dark:text-shark-300">
            Show a code here, then approve it on a device that already has your
            links.
          </span>
        </span>
      </button>
      <button type="button" className={choiceButton} onClick={onApprove}>
        <RiShieldCheckLine
          aria-hidden="true"
          className="text-2xl text-sinbad-500 shrink-0"
        />
        <span>
          <span className="block font-semibold">Approve a new device</span>
          <span className="block text-sm text-shark-600 dark:text-shark-300">
            Scan or type the code shown on the other device to give it this
            list.
          </span>
        </span>
      </button>
    </div>
  )
}

type ShowState =
  | { phase: 'creating' }
  | { phase: 'waiting'; code: string; deadline: number }
  | {
      phase: 'review'
      listLinkCount: number
      isLoading?: boolean
      error?: string
    }
  | { phase: 'ended'; message: string }
  | { phase: 'linked'; copied: number }

const EXPIRED_MESSAGE = 'This code expired before it was approved.'

function formatRemaining(ms: number) {
  const seconds = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

/**
 * On the new device: shows a code, waits for another device to approve it,
 * then asks before joining that list, so a code someone else approved (for
 * example after seeing it over a shoulder) is caught here.
 */
function ShowCodeView({
  linkCount,
  onLinked,
  onDone,
}: {
  linkCount: number
  onLinked: (deviceId: string) => Promise<void>
  onDone: () => void
}) {
  const [state, setState] = useState<ShowState>({ phase: 'creating' })
  const [attempt, setAttempt] = useState(0)
  const [now, setNow] = useState(() => Date.now())
  const tokenRef = useRef<string | null>(null)
  // Once the user joins, closing the modal must not withdraw the request
  const isAcceptedRef = useRef(false)
  const qrDescriptionId = useId()
  const questionId = useId()
  const ref = useStepFocus<HTMLDivElement>(state.phase)

  // Each attempt creates a request and polls it until approved or expired.
  // Leaving (close, unmount, new code) withdraws a request not yet accepted.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `attempt` restarts the request
  useEffect(() => {
    let isCurrent = true
    let timer: ReturnType<typeof setTimeout> | undefined
    let token: string | null = null
    let deadline = 0
    tokenRef.current = null
    isAcceptedRef.current = false
    setState({ phase: 'creating' })

    const isPastDeadline = () => Date.now() > deadline + EXPIRY_GRACE_MS
    const expire = () => setState({ phase: 'ended', message: EXPIRED_MESSAGE })

    const poll = async () => {
      if (!token) return
      try {
        const { data } = await axios.post('/api/pair/claim', {
          token,
          action: 'poll',
        })
        if (!isCurrent) return
        if (data.status === 'approved') {
          setState({ phase: 'review', listLinkCount: data.linkCount ?? 0 })
          return
        }
        if (isPastDeadline()) return expire()
        timer = setTimeout(poll, PAIRING_POLL_INTERVAL_MS)
      } catch (error) {
        if (!isCurrent) return
        if (isNotFound(error) || isPastDeadline()) return expire()
        // Network blips should not end the pairing; keep trying
        timer = setTimeout(poll, PAIRING_POLL_INTERVAL_MS * 2)
      }
    }

    ;(async () => {
      try {
        const { data } = await axios.post('/api/pair', null, getApiConfig())
        if (!isCurrent) {
          // Left before the code arrived (or a Strict Mode rerun)
          cancelPairing(data.token)
          return
        }
        token = data.token
        tokenRef.current = data.token
        // A local deadline, so the client's clock does not matter
        deadline = Date.now() + data.expiresInMs
        setNow(Date.now())
        setState({ phase: 'waiting', code: data.code, deadline })
        timer = setTimeout(poll, PAIRING_POLL_INTERVAL_MS)
      } catch (error) {
        if (!isCurrent) return
        setState({
          phase: 'ended',
          message: getErrorMessage(error, 'Could not create a code.'),
        })
      }
    })()

    return () => {
      isCurrent = false
      clearTimeout(timer)
      if (token && !isAcceptedRef.current) cancelPairing(token)
    }
  }, [attempt])

  // Ticks the countdown; polling decides when the code has expired
  useEffect(() => {
    if (state.phase !== 'waiting') return
    const interval = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(interval)
  }, [state.phase])

  const handleJoin = async (listLinkCount: number) => {
    const token = tokenRef.current
    if (!token || (state.phase === 'review' && state.isLoading)) return
    isAcceptedRef.current = true
    setState({ phase: 'review', listLinkCount, isLoading: true })
    try {
      // Repeating accept returns the same result, so retrying is safe
      const { data } = await axios.post(
        '/api/pair/claim',
        { token, action: 'accept' },
        getApiConfig(),
      )
      // Adopted even if the modal has closed meanwhile; only the page's
      // state changes, which outlives this view
      await onLinked(data.deviceId)
      setState({ phase: 'linked', copied: data.copied ?? 0 })
    } catch (error) {
      if (isNotFound(error)) {
        isAcceptedRef.current = false
        setState({ phase: 'ended', message: EXPIRED_MESSAGE })
        return
      }
      setState({
        phase: 'review',
        listLinkCount,
        error: getErrorMessage(error, 'Could not link this device.'),
      })
    }
  }

  const handleDecline = () => {
    if (tokenRef.current) cancelPairing(tokenRef.current)
    tokenRef.current = null
    setState({
      phase: 'ended',
      message:
        'This device was not linked. If someone else approved your code, get a new code and keep it to yourself.',
    })
  }

  if (state.phase === 'linked') {
    return (
      <DoneStep stepRef={ref} title="This device is linked" onDone={onDone}>
        It now shows the same links as the device that approved it.
        {state.copied > 0 &&
          ` ${plural(state.copied)} from this device ${state.copied === 1 ? 'was' : 'were'} copied into the list.`}
      </DoneStep>
    )
  }

  if (state.phase === 'ended') {
    return (
      <div ref={ref} className="flex flex-col items-center gap-4 text-center">
        <div role="alert">
          <ErrorMessage>{state.message}</ErrorMessage>
        </div>
        <button
          type="button"
          data-autofocus
          className={primaryButton}
          onClick={() => setAttempt((a) => a + 1)}
        >
          Get a new code
        </button>
      </div>
    )
  }

  if (state.phase === 'creating') {
    return (
      <div ref={ref} className="flex flex-col items-center gap-3 py-10">
        <RiLoader4Line
          aria-hidden="true"
          className={cn(spinner, 'text-3xl text-sinbad-500')}
        />
        <progress aria-label="Creating a code" className="sr-only" />
      </div>
    )
  }

  if (state.phase === 'review') {
    const { listLinkCount, isLoading } = state
    const free = Math.max(0, MAX_LINKS - listLinkCount)
    const copyCount = Math.min(linkCount, free)
    return (
      <div ref={ref} className="flex flex-col gap-4">
        <div id={questionId} className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold text-balance">
            A device approved your code. Join its list of{' '}
            {plural(listLinkCount)}?
          </h2>
          <p className="text-sm">
            From now on this device will show and change that list.
            {linkCount > 0 &&
              (copyCount === linkCount
                ? ` The ${plural(linkCount)} saved here will be copied into it.`
                : ` Only the newest ${copyCount} of the ${plural(linkCount)} saved here fit (a list holds up to ${MAX_LINKS}), so only those will be copied.`)}
          </p>
        </div>
        <p className="flex items-start gap-1.5 text-sm p-3 rounded-md bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800">
          <RiErrorWarningFill
            aria-hidden="true"
            className="shrink-0 mt-0.5 text-amber-700 dark:text-amber-400"
          />
          <span>
            Expected a different number of links? Someone else may have approved
            your code. Choose <strong>Not my list</strong>.
          </span>
        </p>
        {state.error && (
          <div role="alert">
            <ErrorMessage>{state.error}</ErrorMessage>
          </div>
        )}
        <div className="flex flex-col justify-center sm:flex-row gap-y-3 sm:gap-x-6">
          <button
            type="button"
            aria-describedby={questionId}
            aria-disabled={isLoading || undefined}
            className={primaryButton}
            onClick={() => handleJoin(listLinkCount)}
          >
            {isLoading && (
              <RiLoader4Line
                aria-hidden="true"
                className={cn(spinner, '-ml-0.5 shrink-0')}
                size={20}
              />
            )}
            Join list
          </button>
          {/* Initial focus goes to the safe choice */}
          <button
            type="button"
            data-autofocus
            aria-describedby={questionId}
            aria-disabled={isLoading || undefined}
            className={secondaryButton}
            onClick={() => !isLoading && handleDecline()}
          >
            Not my list
          </button>
        </div>
        {isLoading && (
          <progress aria-label="Linking this device" className="sr-only" />
        )}
      </div>
    )
  }

  const url = buildPairingUrl(window.location.origin, state.code)
  const formattedCode = formatPairingCode(state.code)

  return (
    <div ref={ref} className="flex flex-col items-center gap-4">
      <p className="text-sm self-stretch">
        On a device that already has your links, open LSavr and choose{' '}
        <strong>Link a device</strong> &rarr;{' '}
        <strong>Approve a new device</strong>. Then scan this code or type it
        in.
      </p>

      {/* The code's colors and quiet zone keep it scannable in forced colors */}
      <figure
        aria-describedby={qrDescriptionId}
        className="rounded-lg p-5 bg-shark-50 forced-color-adjust-none shadow-xs shadow-shark-400 dark:shadow-none"
      >
        <QRCode
          value={url}
          size={220}
          fgColor="#232326"
          bgColor="#f7f7f8"
          aria-hidden="true"
          className="block w-55 max-w-full h-auto"
        />
        <figcaption id={qrDescriptionId} className="sr-only">
          QR code for pairing code {formattedCode}
        </figcaption>
      </figure>

      <p className="font-mono text-3xl font-semibold tracking-widest">
        <span className="sr-only">Code: </span>
        <SpokenCode code={formattedCode} />
      </p>

      <p className="flex items-center gap-2 text-sm text-shark-600 dark:text-shark-300">
        <RiLoader4Line aria-hidden="true" className={spinner} />
        <span>Waiting for approval</span>
        <span aria-hidden="true">·</span>
        <span>expires in {formatRemaining(state.deadline - now)}</span>
      </p>

      <ul className="list-disc pl-5 space-y-1 text-xs text-shark-600 dark:text-shark-300 self-stretch">
        <li>
          A phone&apos;s camera app opens the code in its browser. If you use
          LSavr as an installed app, scan from inside the app instead.
        </li>
        <li>Keep this code to yourself, like a password.</li>
      </ul>

      <button
        type="button"
        data-autofocus
        className={secondaryButton}
        onClick={onDone}
      >
        Cancel
      </button>
    </div>
  )
}

type ApproveState =
  | { phase: 'enter'; error?: string; errorKey?: number }
  | {
      phase: 'confirm'
      code: string
      /** The code came from a link: the person must read its end off the device */
      needsCheck: boolean
      error?: string
      checkError?: string
      isLoading?: boolean
    }
  | { phase: 'approved' }

const ENTER_ERROR = 'Enter the 8-character code shown on the other device.'

/** On a device with the list: takes the new device's code and approves it */
function ApproveView({
  initialCode,
  canApprove,
  linkCount,
  onDone,
}: {
  initialCode?: string
  canApprove: boolean
  linkCount: number
  onDone: () => void
}) {
  const [state, setState] = useState<ApproveState>(
    initialCode
      ? { phase: 'confirm', code: initialCode, needsCheck: true }
      : { phase: 'enter' },
  )
  const [input, setInput] = useState('')
  const [check, setCheck] = useState('')
  const [isScanning, setIsScanning] = useState(false)
  // The scanner stays rendered while its dialog fades out
  const [isScannerShown, onScannerExited, scannerInstance] = usePresence(
    isScanning ? true : null,
  )
  const inputRef = useRef<HTMLInputElement>(null)
  const checkRef = useRef<HTMLInputElement>(null)
  const inputId = useId()
  const errorId = useId()
  const checkId = useId()
  const checkErrorId = useId()
  const questionId = useId()
  const ref = useStepFocus<HTMLDivElement>(state.phase)

  // Moves focus to the field with an error, so its description is read out.
  // Runs after the scanner's dialog returns focus to its opener.
  const enterErrorKey = state.phase === 'enter' ? state.errorKey : undefined
  useEffect(() => {
    if (enterErrorKey) inputRef.current?.focus()
  }, [enterErrorKey])

  const showEnterError = (error: string) =>
    setState({ phase: 'enter', error, errorKey: Date.now() })

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const code = parsePairingInput(input)
    if (code) setState({ phase: 'confirm', code, needsCheck: false })
    else showEnterError(ENTER_ERROR)
  }

  const handleApprove = async () => {
    if (state.phase !== 'confirm' || state.isLoading || !canApprove) return
    const { code, needsCheck } = state
    if (needsCheck && !matchesCodeEnding(check, code)) {
      setState({
        ...state,
        error: undefined,
        checkError: `Type the last ${PAIRING_CHECK_LENGTH} characters of the code shown on the new device.`,
      })
      checkRef.current?.focus()
      return
    }
    setState({ phase: 'confirm', code, needsCheck, isLoading: true })
    try {
      await axios.post('/api/pair/approve', { code }, getApiConfig())
      setState({ phase: 'approved' })
    } catch (error) {
      setState({
        phase: 'confirm',
        code,
        needsCheck,
        error: getErrorMessage(error, 'Could not approve the device.'),
      })
    }
  }

  if (state.phase === 'approved') {
    return (
      <DoneStep stepRef={ref} title="Device approved" onDone={onDone}>
        The other device now asks to confirm. Once it does, it shows your links.
      </DoneStep>
    )
  }

  if (state.phase === 'confirm') {
    const formattedCode = formatPairingCode(state.code)
    const isBusy = state.isLoading || !canApprove
    return (
      <div ref={ref} className="flex flex-col gap-4">
        <div id={questionId} className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold text-balance">
            Give the device showing{' '}
            <span className="font-mono whitespace-nowrap">
              {state.needsCheck ? (
                // From a link, only the start is shown; the rest must be
                // read off the device
                <>
                  <SpokenCode
                    code={formattedCode.slice(0, PAIRING_CHECK_LENGTH)}
                  />
                  <span aria-hidden="true">-····</span>
                  <span className="sr-only">
                    {' '}
                    and {PAIRING_CHECK_LENGTH} more characters
                  </span>
                </>
              ) : (
                <SpokenCode code={formattedCode} />
              )}
            </span>{' '}
            access to your links?
          </h2>
          <p className="text-sm">
            It will be able to see, add, edit and delete{' '}
            {linkCount > 1
              ? `all ${plural(linkCount)} in this list`
              : linkCount === 1
                ? 'the 1 link in this list'
                : 'the links in this list'}
            , now and later. Links saved on that device may be copied in.
          </p>
        </div>
        <p className="flex items-start gap-1.5 text-sm p-3 rounded-md bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800">
          <RiErrorWarningFill
            aria-hidden="true"
            className="shrink-0 mt-0.5 text-amber-700 dark:text-amber-400"
          />
          <span>
            Only approve a code shown on a device you own. Anyone who gets you
            to approve their code gets the same access.
          </span>
        </p>
        {linkCount === 0 && (
          <p className="text-sm text-shark-600 dark:text-shark-300">
            This browser has no saved links. If your links are in another
            browser or in the installed app, approve the code from there.
          </p>
        )}
        {state.needsCheck && (
          <div className="flex flex-col gap-1.5">
            <label htmlFor={checkId} className="text-sm font-medium">
              Last {PAIRING_CHECK_LENGTH} characters of the code on the new
              device
            </label>
            <input
              ref={checkRef}
              id={checkId}
              value={check}
              onChange={(e) => setCheck(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleApprove()
              }}
              placeholder="····"
              autoComplete="off"
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              maxLength={16}
              aria-invalid={state.checkError ? true : undefined}
              aria-describedby={state.checkError ? checkErrorId : undefined}
              className={cn(fieldClasses, 'max-w-32')}
            />
            {state.checkError && (
              <ErrorMessage id={checkErrorId}>{state.checkError}</ErrorMessage>
            )}
          </div>
        )}
        {!canApprove && (
          <p role="status" className="text-sm">
            Waiting for this browser&apos;s list to load…
          </p>
        )}
        {state.error && (
          <div role="alert">
            <ErrorMessage>{state.error}</ErrorMessage>
          </div>
        )}
        <div className="flex flex-col justify-center sm:flex-row gap-y-3 sm:gap-x-6">
          <button
            type="button"
            aria-describedby={questionId}
            aria-disabled={isBusy || undefined}
            className={primaryButton}
            onClick={handleApprove}
          >
            {state.isLoading && (
              <RiLoader4Line
                aria-hidden="true"
                className={cn(spinner, '-ml-0.5 shrink-0')}
                size={20}
              />
            )}
            Approve
          </button>
          {/* Initial focus goes to the safe choice */}
          <button
            type="button"
            data-autofocus
            aria-describedby={questionId}
            aria-disabled={state.isLoading || undefined}
            className={secondaryButton}
            onClick={() => {
              if (state.isLoading) return
              if (initialCode) onDone()
              else setState({ phase: 'enter' })
            }}
          >
            Cancel
          </button>
        </div>
        {state.isLoading && (
          <progress aria-label="Approving device" className="sr-only" />
        )}
      </div>
    )
  }

  return (
    <div ref={ref}>
      <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
        <p className="text-sm">
          On the new device, choose <strong>Link a device</strong> &rarr;{' '}
          <strong>This is the new device</strong> to show a code.
        </p>

        <button
          type="button"
          className={cn(secondaryButton, 'self-start')}
          onClick={() => setIsScanning(true)}
        >
          <BsUpcScan aria-hidden="true" />
          Scan QR code
        </button>

        <div className="flex flex-col gap-1.5">
          <label htmlFor={inputId} className="text-sm font-medium">
            Or type the code
          </label>
          <input
            ref={inputRef}
            id={inputId}
            data-autofocus
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="XXXX-XXXX"
            autoComplete="off"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            maxLength={64}
            aria-invalid={state.error ? true : undefined}
            aria-describedby={state.error ? errorId : undefined}
            className={cn(fieldClasses, 'max-w-56')}
          />
          {state.error && (
            <ErrorMessage id={errorId}>{state.error}</ErrorMessage>
          )}
        </div>

        <button type="submit" className={cn(primaryButton, 'self-start')}>
          Continue
        </button>
      </form>

      {isScannerShown && (
        <ModalScanQR
          // Remounts on reopen, so a scanner reopened while fading out starts fresh
          key={scannerInstance}
          open={isScanning}
          useLabel="Use this code"
          onClose={() => setIsScanning(false)}
          onExited={onScannerExited}
          onScanSuccess={(scannedText) => {
            setIsScanning(false)
            const code = parsePairingInput(scannedText)
            if (code) setState({ phase: 'confirm', code, needsCheck: false })
            else
              showEnterError(
                'That QR code is not an LSavr pairing code. Scan the code shown under Link a device on the new device.',
              )
          }}
        />
      )}
    </div>
  )
}
