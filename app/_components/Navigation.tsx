'use client'

import { useId } from 'react'
import { FaPlus } from 'react-icons/fa6'
import { RiDeviceLine, RiQuestionLine } from 'react-icons/ri'
import NavigationIconButton from '@/_components/NavigationIconButton'
import { MAX_LINKS } from '@/_lib/constants'
import { cn } from '@/_lib/utils'
import type Link from '@/_types/Link'

export default function Navigation({
  links,
  isLoading = false,
  onAddLinkClick,
  onFaqClick,
  onAppleShortcutClick,
  onLinkDeviceClick,
}: {
  links: Link[]
  /** Hides the count until links load, so the first count is not announced */
  isLoading?: boolean
  onAddLinkClick: () => void
  onFaqClick?: () => void
  onAppleShortcutClick?: () => void
  onLinkDeviceClick?: () => void
}) {
  const handleFaqClick = onFaqClick ?? onAppleShortcutClick
  const countId = useId()
  const isFull = links.length >= MAX_LINKS

  return (
    // The bar holds the app title and actions, not navigation links, so it is
    // the page header rather than a nav landmark
    <header
      className={cn(
        'sticky top-0 z-10 grid grid-cols-[1fr_auto_1fr] w-full px-4 py-4',
        'lg:max-w-250 lg:rounded-b-lg lg:px-6 lg:pb-5.5 lg:pt-5',
        'shadow-md dark:shadow-none shadow-shark-400 dark:shadow-neutral-500',
        // The transparent border keeps an edge in forced colors mode, where
        // the shadow is removed
        'border-b border-b-transparent dark:border-b-shark-900',
        'bg-linear-to-b from-white from-50% to-shark-200',
        'dark:bg-linear-to-b dark:from-shark-700 dark:from-50% dark:to-shark-800',
      )}
    >
      <h1 className="self-center place-self-start font-semibold text-2xl">
        LSavr
      </h1>

      <div className="place-self-center">
        <NavigationIconButton
          label="Add link"
          describedBy={isFull && !isLoading ? countId : undefined}
          classes="p-3"
          disabled={isFull}
          onClick={onAddLinkClick}
        >
          <FaPlus
            aria-hidden="true"
            className="text-shark-950 dark:text-shark-50"
            size={18}
          />
        </NavigationIconButton>
      </div>

      <div className="self-center place-self-end flex items-center gap-x-3">
        {/* Rendered with its first count, which live regions do not announce;
            later changes are */}
        {!isLoading && (
          <span
            id={countId}
            role="status"
            className="text-xs text-shark-700 dark:text-shark-200"
          >
            <span aria-hidden="true">
              {links.length}/{MAX_LINKS}
            </span>
            <span className="sr-only">
              {isFull
                ? `Link limit reached: ${links.length} of ${MAX_LINKS} links`
                : `${links.length} of ${MAX_LINKS} links`}
            </span>
          </span>
        )}
        {onLinkDeviceClick && (
          <NavigationIconButton
            label="Link a device"
            classes="p-2"
            onClick={onLinkDeviceClick}
          >
            <RiDeviceLine
              aria-hidden="true"
              className="text-shark-950 dark:text-shark-50"
            />
          </NavigationIconButton>
        )}
        {handleFaqClick && (
          <NavigationIconButton
            label="FAQ"
            classes="p-2"
            onClick={handleFaqClick}
          >
            <RiQuestionLine
              aria-hidden="true"
              className="text-shark-950 dark:text-shark-50"
            />
          </NavigationIconButton>
        )}
      </div>
    </header>
  )
}
