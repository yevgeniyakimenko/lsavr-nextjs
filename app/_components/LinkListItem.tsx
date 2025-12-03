import { useState } from 'react'
import Link from 'next/link'

import IconButton from './LinkIconButton'

import { newTab } from '@/_share/SVG'
import classNames from 'classnames'

import LinkType from '@/_types/Link'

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
        'shadow-sm shadow-shark-400 dark:shadow-none'
      )}
    >
      <div
        className={classNames(
          'link flex flex-col gap-y-4 p-4',
          'bg-gradient-to-b dark:bg-sinbad-800',
          'from-sinbad-200 from-50% to-sinbad-300',
          'dark:bg-gradient-to-b dark:from-sinbad-800 dark:from-50% dark:to-sinbad-900'
        )}
      >
        <div className='flex items-center justify-between min-h-16 '>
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
                item.isLink ? 'hover:text-black hover:dark:text-white' : ''
              )}
            >
              <div
                title={`Open new tab for ${item.link}`}
                className={classNames(
                  'flex items-center gap-x-2',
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

                <div className='w-3 h-3'>
                  {isHovered && item.isLink ? (
                    newTab
                  ) : (
                    <div className='w-3 h-3' />
                  )}
                </div>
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
              <div className='flex items-center gap-x-2'>
                <a
                  href={item.link}
                  target='_blank'
                  rel='noreferrer'
                  className='cursor-pointer underline break-all'
                >
                  <p>{item.link}</p>
                </a>
                {item.isLink && <div className='w-4 h-4'>{newTab}</div>}
              </div>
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
            'bg-gradient-to-b from-shark-100 from-50% to-shark-200',
            'dark:bg-gradient-to-b dark:from-shark-800 dark:from-50% dark:to-shark-900'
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
