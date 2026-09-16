import { useEffect, useState } from 'react'
import { FaApple, FaCheck, FaCopy } from 'react-icons/fa'
import { IoClose } from 'react-icons/io5'
import { RiQuestionLine } from 'react-icons/ri'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/_components/ui/tabs'
import { LSAVR_DEVICE_ID } from '@/_lib/constants'
import { cn } from '@/_lib/utils'

export default function ModalFaq({
  onClose,
  deviceId: propDeviceId,
}: {
  onClose: () => void
  deviceId?: string
}) {
  const [copiedField, setCopiedField] = useState<
    'url' | 'apiUrl' | 'id' | 'json' | ''
  >('')
  const [localDeviceId, setLocalDeviceId] = useState<string>('')
  const [currentOrigin, setCurrentOrigin] = useState<string>(
    'https://your-domain.com',
  )

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setCurrentOrigin(window.location.origin)
      const storedId = localStorage.getItem(LSAVR_DEVICE_ID)
      if (storedId) {
        setLocalDeviceId(storedId)
      }
    }
  }, [])

  const deviceId = propDeviceId || localDeviceId
  const shareUrlTemplate = `${currentOrigin}/?url=`
  const jsonPayloadExample = JSON.stringify(
    { link: '[Shortcut Input]' },
    null,
    2,
  )

  const handleCopy = (
    text: string,
    field: 'url' | 'apiUrl' | 'id' | 'json',
  ) => {
    if (!text) return

    const copySuccess = () => {
      setCopiedField(field)
      setTimeout(() => setCopiedField(''), 2000)
    }

    if (navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(text)
        .then(copySuccess)
        .catch((err) => {
          console.warn('Failed to copy text:', err)
        })
    } else {
      // Fallback for non-secure contexts (plain HTTP on local LAN)
      try {
        const textarea = document.createElement('textarea')
        textarea.value = text
        textarea.style.position = 'fixed'
        textarea.style.opacity = '0'
        document.body.appendChild(textarea)
        textarea.focus()
        textarea.select()
        const successful = document.execCommand('copy')
        document.body.removeChild(textarea)
        if (successful) copySuccess()
      } catch (err) {
        console.warn('Clipboard fallback failed:', err)
      }
    }
  }

  return (
    <div
      className={cn(
        'relative grow max-w-2xl max-h-[90vh] overflow-y-auto rounded-lg p-6 lg:p-8',
        'bg-shark-50 dark:bg-shark-950',
        'shadow-lg dark:shadow-none shadow-shark-400',
        'text-shark-900 dark:text-shark-100',
        'border border-shark-200 dark:border-shark-800',
      )}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        if (e.key === 'Escape') return
        e.stopPropagation()
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="faq-modal-title"
    >
      <div className="flex items-center justify-between pb-4 border-b border-shark-200 dark:border-shark-800">
        <div className="flex items-center gap-2">
          <RiQuestionLine className="text-2xl text-sinbad-500 shrink-0" />
          <h2 id="faq-modal-title" className="text-xl font-semibold">
            Frequently Asked Questions
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded-md text-shark-500 hover:text-shark-900 dark:hover:text-shark-100 cursor-pointer"
          aria-label="Close dialog"
        >
          <IoClose size={24} />
        </button>
      </div>

      <Tabs defaultValue="apple-share" className="mt-4 w-full">
        <div className="w-full overflow-x-auto pb-1 [scrollbar-width:thin] [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-shark-300 dark:[&::-webkit-scrollbar-thumb]:bg-shark-700">
          <TabsList className="inline-flex h-9 w-max min-w-full justify-start gap-1">
            <TabsTrigger
              value="apple-share"
              className="flex items-center gap-1.5 shrink-0"
            >
              <FaApple className="text-sm" />
              <span>Apple Share</span>
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent
          value="apple-share"
          className="mt-4 space-y-4 text-sm text-shark-700 dark:text-shark-300 leading-relaxed focus-visible:outline-none"
        >
          <div>
            <h3 className="text-base font-semibold text-shark-900 dark:text-shark-100 mb-1">
              Share to LSavr on your iPhone, iPad, or Mac
            </h3>
            <p>
              Unlike Android, Apple operating systems do not support the Web
              Share Target API for web apps. To share links directly from
              Safari, Twitter, or YouTube into LSavr, use the free{' '}
              <strong>Apple Shortcuts</strong> app.
            </p>
          </div>

          <div className="p-4 rounded-lg bg-shark-100 dark:bg-shark-900 border border-shark-200 dark:border-shark-800 space-y-3">
            <h3 className="font-semibold text-shark-900 dark:text-shark-100 flex items-center gap-2">
              <span>Option 1: Quick Interactive Save (Recommended)</span>
            </h3>
            <ol className="list-decimal list-inside space-y-2 text-xs">
              <li>
                Open the <strong>Shortcuts</strong> app on your iPhone, iPad, or
                Mac and tap or click <strong>+</strong>.
              </li>
              <li>
                Tap or click the (i) info button (at the bottom on iOS, or in
                the right sidebar on Mac) and enable{' '}
                <strong>&ldquo;Show in Share Sheet&rdquo;</strong> (accept URLs,
                Web Pages, and Text).
              </li>
              <li>
                Add the <strong>&ldquo;URL Encode&rdquo;</strong> action on{' '}
                <code>[Shortcut Input]</code> so links with parameters (e.g.
                YouTube timestamps) are preserved.
              </li>
              <li>
                Add the <strong>&ldquo;Open URLs&rdquo;</strong> action.
              </li>
              <li>
                Set the URL to:
                <div className="mt-1 flex items-center gap-2">
                  <code className="p-2 rounded bg-white dark:bg-shark-950 font-mono text-[11px] text-sinbad-600 dark:text-sinbad-400 break-all flex-1 border border-shark-300 dark:border-shark-800">
                    {shareUrlTemplate}[URL Encoded Text]
                  </code>
                  <button
                    type="button"
                    onClick={() => handleCopy(shareUrlTemplate, 'url')}
                    className="px-3 py-1.5 rounded bg-sinbad-500 hover:bg-sinbad-600 text-white font-medium text-xs flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    {copiedField === 'url' ? <FaCheck /> : <FaCopy />}
                    <span>{copiedField === 'url' ? 'Copied' : 'Copy URL'}</span>
                  </button>
                </div>
              </li>
            </ol>
            <p className="text-xs text-shark-500 italic">
              Whenever you share from Safari or any app and select this
              shortcut, LSavr will open with the link pre-filled and ready to
              save!
            </p>
          </div>

          <div className="p-4 rounded-lg bg-shark-100 dark:bg-shark-900 border border-shark-200 dark:border-shark-800 space-y-3">
            <h3 className="font-semibold text-shark-900 dark:text-shark-100">
              Option 2: Instant Background Save (Advanced)
            </h3>
            <p className="text-xs">
              Save instantly in the background without opening the browser. In
              Shortcuts, add the{' '}
              <strong>&ldquo;Get Contents of URL&rdquo;</strong> action:
            </p>
            <ul className="list-disc list-inside space-y-1.5 text-xs text-shark-600 dark:text-shark-400">
              <li>
                <div className="inline-flex items-center gap-2 flex-wrap">
                  <span>
                    <strong>URL:</strong> <code>{currentOrigin}/api/link</code>
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(`${currentOrigin}/api/link`, 'apiUrl')
                    }
                    className="px-2 py-0.5 rounded bg-shark-200 dark:bg-shark-800 hover:bg-shark-300 dark:hover:bg-shark-700 text-shark-900 dark:text-shark-100 font-medium text-xs inline-flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    {copiedField === 'apiUrl' ? <FaCheck /> : <FaCopy />}
                    <span>
                      {copiedField === 'apiUrl' ? 'Copied' : 'Copy URL'}
                    </span>
                  </button>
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
              <div className="flex items-center gap-2">
                <code className="p-2 rounded bg-white dark:bg-shark-950 font-mono text-[11px] text-shark-800 dark:text-shark-200 break-all flex-1 border border-shark-300 dark:border-shark-800">
                  {deviceId || 'Loading device ID...'}
                </code>
                <button
                  type="button"
                  disabled={!deviceId}
                  onClick={() => handleCopy(deviceId, 'id')}
                  className={cn(
                    'px-3 py-1.5 rounded font-medium text-xs flex items-center gap-1 shrink-0 transition-opacity',
                    deviceId
                      ? 'bg-shark-200 dark:bg-shark-800 hover:bg-shark-300 dark:hover:bg-shark-700 text-shark-900 dark:text-shark-100 cursor-pointer'
                      : 'opacity-50 cursor-not-allowed bg-shark-200 dark:bg-shark-800 text-shark-400',
                  )}
                >
                  {copiedField === 'id' ? <FaCheck /> : <FaCopy />}
                  <span>{copiedField === 'id' ? 'Copied' : 'Copy ID'}</span>
                </button>
              </div>
            </div>

            <div className="space-y-1">
              <span className="text-[11px] font-medium text-shark-600 dark:text-shark-400">
                Request Body (JSON):
              </span>
              <div className="flex items-start gap-2">
                <pre className="p-2 rounded bg-white dark:bg-shark-950 font-mono text-[11px] text-shark-800 dark:text-shark-200 break-all flex-1 border border-shark-300 dark:border-shark-800 overflow-x-auto">
                  {jsonPayloadExample}
                </pre>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy('{"link":"[Shortcut Input]"}', 'json')
                  }
                  className="px-3 py-1.5 rounded bg-shark-200 dark:bg-shark-800 hover:bg-shark-300 dark:hover:bg-shark-700 text-shark-900 dark:text-shark-100 font-medium text-xs flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  {copiedField === 'json' ? <FaCheck /> : <FaCopy />}
                  <span>{copiedField === 'json' ? 'Copied' : 'Copy JSON'}</span>
                </button>
              </div>
            </div>
          </div>
        </TabsContent>
      </Tabs>

      <div className="mt-6 flex justify-end">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-md bg-sinbad-500 hover:bg-sinbad-600 text-white font-medium text-sm cursor-pointer transition-colors"
        >
          Got it
        </button>
      </div>
    </div>
  )
}

export { ModalFaq }
