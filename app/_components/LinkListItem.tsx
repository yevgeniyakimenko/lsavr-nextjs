import classNames from 'classnames'
import Link from 'next/link'
import { useState } from 'react'
import { FiExternalLink } from 'react-icons/fi'

import IconButton from '@/_components/LinkIconButton'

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
  const [isHovered, setIsHovered] = useState<boolean>(false)

  return (
    <li
      className={classNames(
        'linkListItem block rounded-lg overflow-hidden',
        'shadow-xs shadow-shark-400 dark:shadow-none'
      )}
    >
      <div
        className={classNames(
          'link flex flex-col gap-y-4 p-4',
          'bg-linear-to-b dark:bg-sinbad-800',
          'from-sinbad-200 from-50% to-sinbad-300',
          'dark:bg-linear-to-b dark:from-sinbad-800 dark:from-50% dark:to-sinbad-900'
        )}
      >
        <div className='flex items-center justify-between'>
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
              className={classNames(
                'mx-4 pt-0.5 hidden sm:block font-light',
                item.isLink ? 'hover:text-black dark:hover:text-white' : ''
              )}
            >
              <div
                title={`Open new tab for ${item.link}`}
                className={classNames(
                  'flex items-center gap-x-1.5',
                  isHovered && item.isLink ? ' cursor-pointer' : ''
                )}
                onMouseEnter={() => setIsHovered(true)}
                onMouseLeave={() => setIsHovered(false)}
                /* onClick={() => {
                  window.open(item.link, "_blank")
                }} */
              >
                {item.isLink ? (
                  <Link
                    href={item.link}
                    target='_blank'
                    className={classNames(
                      'break-all',
                      isHovered && item.isLink ? 'underline' : ''
                    )}
                  >
                    {item.link}
                  </Link>
                ) : (
                  <span
                    className={classNames(
                      'break-all',
                      isHovered && item.isLink ? 'underline' : ''
                    )}
                  >
                    {item.link}
                  </span>
                )}

                {isHovered && item.isLink ? (
                  <FiExternalLink
                    className='text-shark-950 dark:text-shark-100'
                    size={14}
                  />
                ) : (
                  <div className='w-3.5 h-3.5' />
                )}
              </div>
            </div>
          )}

          <div className='flex gap-x-4'>
            {item.link && (
              <IconButton
                icon={'qr'}
                onClick={onShowQR}
                classes=''
                title='Generate QR for this link'
              />
            )}

            {item.link && (
              <IconButton
                icon={showCopySuccess ? 'success' : 'copy'}
                onClick={() => handleCopy(item)}
                classes=''
                title='Copy this link'
              />
            )}

            <IconButton
              icon='edit'
              onClick={onEdit}
              classes=''
              title='Edit this link'
            />
            <IconButton
              icon='delete'
              onClick={onDelete}
              classes=''
              title='Delete this link'
            />
          </div>
        </div>

        {/* Mobile */}
        {item.link && (
          <div className='flex items-center justify-center sm:hidden font-light'>
            {item.isLink ? (
              <p className='break-normal text-center'>
                <a
                  href={item.link}
                  target='_blank'
                  rel='noreferrer'
                  className='cursor-pointer underline break-all inline mr-1.5'
                >
                  {item.link}
                </a>
                {item.isLink && (
                  <FiExternalLink
                    className='inline-block text-shark-800 dark:text-shark-100 mb-1'
                    size={14}
                  />
                )}
              </p>
            ) : (
              <span>{item.link}</span>
            )}
          </div>
        )}
      </div>

      {item.description && (
        <div
          className={classNames(
            'description px-4 py-3 min-h-14 font-light',
            'bg-linear-to-b from-shark-100 from-50% to-shark-200',
            'dark:bg-linear-to-b dark:from-shark-800 dark:from-50% dark:to-shark-900'
          )}
        >
          {item.description}
        </div>
      )}
    </li>
  )

  function handleCopy(item: { link: string }) {
    setShowCopySuccess(true)
    navigator.clipboard.writeText(item.link)
    setTimeout(() => {
      setShowCopySuccess(false)
    }, 2000)
  }
}
