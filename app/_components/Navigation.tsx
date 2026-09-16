'use client'

import { FaApple, FaRegSave } from 'react-icons/fa'
import { FaPlus } from 'react-icons/fa6'
import NavigationIconButton from '@/_components/NavigationIconButton'
import { MAX_LINKS } from '@/_lib/constants'
import { cn } from '@/_lib/utils'
import { useIsAppleDevice } from '@/_lib/utils/device'
import { exportLinksToTsv } from '@/_lib/utils/export'
import type Link from '@/_types/Link'

export default function Navigation({
  links,
  onAddLinkClick,
  onAppleShortcutClick,
}: {
  links: Link[]
  onAddLinkClick: () => void
  onAppleShortcutClick?: () => void
}) {
  const isApple = useIsAppleDevice()

  return (
    <nav
      aria-label="Main Navigation"
      className={cn(
        'sticky top-0 z-10 grid grid-cols-3 w-full px-4 py-4',
        'lg:w-250 lg:rounded-b-lg lg:px-6 lg:pb-5.5 lg:pt-5',
        'shadow-md dark:shadow-none shadow-shark-400 dark:shadow-neutral-500',
        'dark:border-b dark:border-b-shark-900',
        'bg-linear-to-b from-white from-50% to-shark-200',
        'dark:bg-linear-to-b dark:from-shark-700 dark:from-50% dark:to-shark-800',
      )}
    >
      <div className="w-fit self-center place-self-start">
        <h1 className="font-semibold text-2xl">LSavr</h1>
      </div>

      <div className="place-self-center">
        <NavigationIconButton
          title="Add a new link"
          classes="p-3"
          disabled={links.length >= MAX_LINKS}
          onClick={onAddLinkClick}
        >
          <FaPlus className="text-shark-950 dark:text-shark-50" size={18} />
        </NavigationIconButton>
      </div>

      <div className="self-center place-self-end flex items-center gap-x-3">
        <span
          role="status"
          aria-label={`Link count: ${links.length} of ${MAX_LINKS}`}
          className="text-xs text-neutral-500"
        >
          {links.length}/{MAX_LINKS}
        </span>
        {isApple && onAppleShortcutClick && (
          <NavigationIconButton
            title="Setup Apple Shortcuts share"
            classes="p-2"
            onClick={onAppleShortcutClick}
          >
            <FaApple className="text-shark-950 dark:text-shark-50" size={16} />
          </NavigationIconButton>
        )}
        <NavigationIconButton
          title="Save all links as a tab-separated CSV table"
          classes="p-2"
          disabled={links.length === 0}
          onClick={() => exportLinksToTsv(links)}
        >
          <FaRegSave className="text-shark-950 dark:text-shark-50" size={16} />
        </NavigationIconButton>
      </div>
    </nav>
  )
}
