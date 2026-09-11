import { RiLoader4Line } from 'react-icons/ri'
import { cn } from '@/_lib/utils'
import type Link from '@/_types/Link'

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
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        if (e.key === 'Escape') return
        e.stopPropagation()
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-dialog-title"
    >
      <h2
        id="delete-dialog-title"
        className="text-xl font-semibold text-center"
      >
        Are you sure you want to delete this link?
      </h2>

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
                    className="cursor-pointer underline break-all"
                  >
                    <p>{item.link}</p>
                  </a>
                ) : (
                  <span>{item.link}</span>
                )}
              </div>
            )}
          </div>
        </div>

        {item.description && (
          <div className="description p-4 bg-shark-50 dark:bg-shark-900 rounded-b-md">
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
            'bg-linear-to-b',
            'from-red-500 from-50% to-red-600',
            'hover:from-red-600 hover:to-red-700',
            'active:from-red-700 active:to-red-800',
            'dark:from-red-800 dark:from-50% dark:to-red-900',
            'dark:hover:from-red-700 dark:hover:to-red-800',
            'dark:active:from-red-600 dark:active:to-red-700',
            isLoading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer',
          )}
          onClick={(e) => {
            e.preventDefault()
            onConfirm()
          }}
        >
          {isLoading && (
            <div className="-ml-0.5">
              <RiLoader4Line className="animate-spin" size={20} />
            </div>
          )}
          Confirm
        </button>

        <button
          type="button"
          disabled={isLoading}
          className={cn(
            'px-6 py-2 rounded-md border sm:min-w-36',
            'border-shark-200 hover:border-shark-400 active:border-shark-500',
            'dark:border-shark-800 dark:hover:border-shark-600 dark:active:border-shark-500',
            isLoading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer',
          )}
          onClick={(e) => {
            e.preventDefault()
            onCancel()
          }}
        >
          Cancel
        </button>
      </div>
    </div>
  )
}
