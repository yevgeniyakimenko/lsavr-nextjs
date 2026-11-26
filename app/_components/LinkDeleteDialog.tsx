import { RiLoader4Line } from 'react-icons/ri'
import { cn } from '@/_lib/utils'
import type Link from '@/_types/Link'

export const DELETE_DIALOG_TITLE_ID = 'delete-dialog-title'

// Spinners slow down rather than stop under reduced motion, so activity stays visible.
const spinner =
  'motion-safe:animate-spin motion-reduce:animate-[spin_6s_linear_infinite]'

export default function DeleteDialog({
  item,
  isLoading = false,
  onConfirm,
  onCancel,
}: {
  item: Link
  isLoading?: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  return (
    <div
      className={cn(
        'grow flex flex-col gap-y-6 max-w-3xl rounded-lg px-4 lg:px-8 pt-8 pb-6',
        'bg-white dark:bg-shark-950',
        'shadow-xs shadow-shark-400 dark:shadow-none',
      )}
    >
      {/* Names the surrounding <dialog> (see ModalBackground) */}
      <h1
        id={DELETE_DIALOG_TITLE_ID}
        className="text-xl font-semibold text-center"
      >
        Are you sure you want to delete this link?
      </h1>

      <div
        className={cn(
          'linkListItem block text-sm rounded-lg overflow-hidden font-light',
          'shadow-xs shadow-shark-400 dark:shadow-none',
        )}
      >
        <div
          className={cn(
            'link flex flex-col gap-y-4 p-4 rounded-t-md',
            'bg-sinbad-300 dark:bg-sinbad-800',
          )}
        >
          <div className="flex items-center justify-center min-h-16 ">
            {item.link && (
              <div className="pt-0.5 ">
                {item.isLink ? (
                  <a
                    href={item.link}
                    target="_blank"
                    rel="noreferrer"
                    className="cursor-pointer underline wrap-anywhere"
                  >
                    {item.link}
                  </a>
                ) : (
                  <span className="wrap-anywhere">{item.link}</span>
                )}
              </div>
            )}
          </div>
        </div>

        {item.description && (
          <div className="description p-4 bg-shark-50 dark:bg-shark-900 rounded-b-md wrap-break-word">
            {item.description}
          </div>
        )}
      </div>

      <div className="flex flex-col justify-center sm:flex-row gap-y-4 sm:gap-x-8">
        <button
          type="button"
          disabled={isLoading}
          className={cn(
            'px-6 py-2 text-white rounded-md sm:min-w-36 flex flex-row gap-1.5 items-center justify-center',
            // A transparent border becomes visible in forced colors mode, which
            // drops gradients and would leave the button without an edge
            'border border-transparent',
            // Every stop keeps white text at 4.5:1 or more
            'bg-linear-to-b',
            'from-red-600 from-50% to-red-700',
            'enabled:hover:from-red-700 enabled:hover:to-red-800',
            'enabled:active:from-red-800 enabled:active:to-red-900',
            'dark:from-red-800 dark:from-50% dark:to-red-900',
            'dark:enabled:hover:from-red-700 dark:enabled:hover:to-red-800',
            'dark:enabled:active:from-red-600 dark:enabled:active:to-red-700',
            'cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
          )}
          onClick={onConfirm}
        >
          {isLoading && (
            <RiLoader4Line
              aria-hidden="true"
              className={cn(spinner, '-ml-0.5 shrink-0')}
              size={20}
            />
          )}
          Delete
        </button>

        {/* Initial focus goes to the safe action of a destructive confirmation */}
        <button
          type="button"
          data-autofocus
          disabled={isLoading}
          className={cn(
            'px-6 py-2 rounded-md border sm:min-w-36',
            'border-shark-200 enabled:hover:border-shark-400 enabled:active:border-shark-500',
            'dark:border-shark-800 dark:enabled:hover:border-shark-600 dark:enabled:active:border-shark-500',
            'cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
          )}
          onClick={onCancel}
        >
          Cancel
        </button>
      </div>

      {/* Indeterminate progress exposes the busy state without a noisy live region */}
      {isLoading && <progress aria-label="Deleting link" className="sr-only" />}
    </div>
  )
}
