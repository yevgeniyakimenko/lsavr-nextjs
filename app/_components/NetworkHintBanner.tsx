import { IoClose } from 'react-icons/io5'
import { RiDeviceLine } from 'react-icons/ri'
import { cn } from '@/_lib/utils'

/**
 * Shown to a new browser on a network where LSavr is already used. It only
 * suggests pairing; the list is shared once another device approves it.
 */
export default function NetworkHintBanner({
  onLinkClick,
  onDismiss,
}: {
  onLinkClick: () => void
  onDismiss: () => void
}) {
  return (
    <section
      aria-label="Link this device"
      className={cn(
        'flex items-start gap-3 w-full lg:max-w-250 p-4 rounded-lg text-sm',
        'bg-sinbad-50 dark:bg-sinbad-950/50 border border-sinbad-300 dark:border-sinbad-800',
      )}
    >
      <RiDeviceLine
        aria-hidden="true"
        className="text-xl text-sinbad-600 dark:text-sinbad-400 shrink-0"
      />
      <div className="grow flex flex-col sm:flex-row sm:items-center gap-3">
        <p className="grow">
          Already using LSavr on another device? Link this one to see the same
          links.
        </p>
        <button
          type="button"
          onClick={onLinkClick}
          className={cn(
            'self-start shrink-0 px-4 py-1.5 rounded-md text-white cursor-pointer',
            // 44px touch target
            'pointer-coarse:min-h-11',
            'bg-sinbad-700 hover:bg-sinbad-800 dark:bg-sinbad-800 dark:hover:bg-sinbad-700',
            'border border-transparent',
            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-shark-950 dark:focus-visible:outline-shark-300',
          )}
        >
          Link this device
        </button>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss"
        title="Dismiss"
        className={cn(
          'shrink-0 inline-flex items-center justify-center p-1 rounded-md cursor-pointer',
          'pointer-coarse:min-w-11 pointer-coarse:min-h-11',
          'text-shark-600 hover:text-shark-900 dark:text-shark-300 dark:hover:text-shark-100',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-shark-950 dark:focus-visible:outline-shark-300',
        )}
      >
        <IoClose aria-hidden="true" size={18} />
      </button>
    </section>
  )
}
