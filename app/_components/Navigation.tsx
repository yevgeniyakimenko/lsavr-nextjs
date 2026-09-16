'use client'

import { FaApple, FaRegSave } from 'react-icons/fa'
import { FaPlus } from 'react-icons/fa6'
import NavigationIconButton from '@/_components/NavigationIconButton'
import { cn } from '@/_lib/utils'
import { useIsAppleDevice } from '@/_lib/utils/device'
import type Link from '@/_types/Link'

function escapeTsvField(value: string | undefined): string {
  if (!value) return '""'
  let sanitized = value
  // Neutralize CSV/Spreadsheet formula injection (including leading whitespace/control chars)
  if (/^[\s\t\r\n]*[=+@\-|%]/.test(sanitized)) {
    sanitized = `'${sanitized}`
  }
  // Escape double quotes by doubling them
  return `"${sanitized.replaceAll('"', '""')}"`
}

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
      className={cn(
        'sticky top-0 z-10 grid grid-cols-3 w-full px-4 py-4',
        'lg:w-[1000px] lg:rounded-b-lg lg:px-6 lg:pb-[22px] lg:pt-5',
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
          onClick={onAddLinkClick}
        >
          <FaPlus className="text-shark-950 dark:text-shark-50" size={18} />
        </NavigationIconButton>
      </div>

      <div className="self-center place-self-end flex items-center gap-x-3">
        <span className="text-xs text-neutral-500">{links.length}/50</span>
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
          onClick={handleCopy}
        >
          <FaRegSave className="text-shark-950 dark:text-shark-50" size={16} />
        </NavigationIconButton>
      </div>
    </nav>
  )

  function handleCopy() {
    const delimiter = '\t'
    let csvData = `Link${delimiter}Description\n`
    links.forEach((link) => {
      csvData += `${escapeTsvField(link.link)}${delimiter}${escapeTsvField(link.description)}\n`
    })

    const blob = new Blob([csvData], {
      type: 'text/tab-separated-values;charset=utf-8;',
    })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.style.display = 'none'
    a.href = url
    a.download = 'Lsavr-links.csv'
    document.body.appendChild(a)
    a.click()
    setTimeout(() => {
      if (document.body.contains(a)) {
        document.body.removeChild(a)
      }
      window.URL.revokeObjectURL(url)
    }, 100)
  }
}
