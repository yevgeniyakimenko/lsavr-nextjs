'use client'

import { FaRegSave } from 'react-icons/fa'
import { FaPlus } from 'react-icons/fa6'
import { RiQuestionLine } from 'react-icons/ri'
import NavigationIconButton from '@/_components/NavigationIconButton'
import { MAX_LINKS } from '@/_lib/constants'
import { cn } from '@/_lib/utils'
import { exportLinksToTsv } from '@/_lib/utils/export'
import type Link from '@/_types/Link'

export default function Navigation({
  links,
  onAddLinkClick,
  onFaqClick,
  onAppleShortcutClick,
}: {
  links: Link[]
  onAddLinkClick: () => void
  onFaqClick?: () => void
  onAppleShortcutClick?: () => void
}) {
  const handleFaqClick = onFaqClick ?? onAppleShortcutClick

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
        {handleFaqClick && (
          <NavigationIconButton
            title="FAQ"
            classes="p-2"
            onClick={handleFaqClick}
          >
            <RiQuestionLine className="text-shark-950 dark:text-shark-50" />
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
