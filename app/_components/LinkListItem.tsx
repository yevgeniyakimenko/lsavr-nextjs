import { useState } from 'react'
import { FiExternalLink } from 'react-icons/fi'
import IconButton from '@/_components/LinkIconButton'
import { cn } from '@/_lib/utils'

import type LinkType from '@/_types/Link'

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
  const [showCopySuccess, setShowCopySuccess] = useState<boolean>(false)

  return (
    <li
      className={cn(
        'linkListItem block rounded-lg overflow-hidden',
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
          <div>
            {/* <IconButton
              icon={item.favorite ? "favorite" : "unfavorite"}
              onClick={() => {}}
              classes=""
              title="Favorite this link"
            /> */}
          </div>

          {item.link && (
            <div
              className={cn(
                'mx-4 pt-0.5 hidden sm:block font-light',
                item.isLink ? 'hover:text-black dark:hover:text-white' : '',
              )}
            >
              <div
                title={`Open new tab for ${item.link}`}
                className={cn(
                  'group flex items-center gap-x-1.5',
                  item.isLink ? ' cursor-pointer' : '',
                )}
                role="presentation"
              >
                {item.isLink ? (
                  <a
                    href={item.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="gap-x-1.5 break-all"
                  >
                    <span className="group-hover:underline">{item.link}</span>
                    <FiExternalLink
                      className="inline-block mb-0.75 ml-1 opacity-0 group-hover:opacity-100 text-shark-900 dark:text-shark-100"
                      size={14}
                    />
                  </a>
                ) : (
                  <>
                    <span className="break-all">{item.link}</span>
                    <div className="w-3.5 h-3.5" />
                  </>
                )}
              </div>
            </div>
          )}

          <div className="flex gap-x-4">
            {item.link && (
              <IconButton
                icon={'qr'}
                onClick={onShowQR}
                classes=""
                title="Generate QR for this link"
              />
            )}

            {item.link && (
              <IconButton
                icon={showCopySuccess ? 'success' : 'copy'}
                onClick={async () => await handleCopy(item)}
                classes=""
                title="Copy this link"
              />
            )}

            <IconButton
              icon="edit"
              onClick={onEdit}
              classes=""
              title="Edit this link"
            />
            <IconButton
              icon="delete"
              onClick={onDelete}
              classes=""
              title="Delete this link"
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
                  className="cursor-pointer underline break-all inline mr-1.5"
                >
                  {item.link}
                  <FiExternalLink
                    className="inline-block text-shark-900 dark:text-shark-100 mb-0.75 ml-1"
                    size={14}
                  />
                </a>
              </p>
            ) : (
              <span>{item.link}</span>
            )}
          </div>
        )}
      </div>

      {item.description && (
        <div
          className={cn(
            'description px-4 py-3 min-h-14 font-light',
            'bg-linear-to-b from-shark-100 from-50% to-shark-200',
            'dark:bg-linear-to-b dark:from-shark-800 dark:from-50% dark:to-shark-900',
          )}
        >
          {item.description}
        </div>
      )}
    </li>
  )

  async function handleCopy(item: { link: string }) {
    if (!navigator.clipboard) {
      console.warn('Clipboard API not available in this context')
      return
    }
    try {
      await navigator.clipboard.writeText(item.link)
      setShowCopySuccess(true)
      setTimeout(() => {
        setShowCopySuccess(false)
      }, 2000)
    } catch (err) {
      console.warn('Failed to copy link:', err)
    }
  }
}
