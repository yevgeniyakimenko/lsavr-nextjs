import type { IconType } from 'react-icons'
import { FaRegTrashCan } from 'react-icons/fa6'
import { FiCopy, FiEdit } from 'react-icons/fi'
import { HiQrCode } from 'react-icons/hi2'
import { TbCheck } from 'react-icons/tb'
import { cn } from '@/_lib/utils'

type LinkIconButtonType = 'copy' | 'delete' | 'edit' | 'qr' | 'success'

const ICONS: Record<
  LinkIconButtonType,
  { Icon: IconType; size: number; className?: string }
> = {
  copy: { Icon: FiCopy, size: 18, className: '-rotate-90' },
  edit: { Icon: FiEdit, size: 18 },
  delete: { Icon: FaRegTrashCan, size: 18 },
  success: { Icon: TbCheck, size: 20 },
  qr: { Icon: HiQrCode, size: 20 },
}

export default function LinkIconButton({
  icon,
  label,
  describedBy,
  onClick,
  classes = '',
}: {
  icon: LinkIconButtonType
  /** Accessible name and tooltip of the icon-only button */
  label: string
  /** Id of the element that tells which link the button acts on */
  describedBy?: string
  onClick: () => void
  classes?: string
}) {
  const { Icon, size, className } = ICONS[icon]
  const isDelete = icon === 'delete'

  return (
    <button
      type="button"
      aria-label={label}
      aria-describedby={describedBy}
      title={label}
      className={cn(
        'flex items-center justify-center rounded-sm min-h-9.5 min-w-9.5 cursor-pointer',
        'shadow-xs dark:shadow-none shadow-shark-500',
        // A transparent border becomes visible in forced colors mode, which
        // would otherwise leave the button without an edge
        'border border-transparent',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-shark-950 dark:focus-visible:outline-shark-300',
        isDelete
          ? 'bg-jaffa-50 hover:bg-jaffa-100 active:bg-jaffa-200 dark:bg-red-600/20 dark:hover:bg-red-600/40 dark:active:bg-red-800/60 dark:border-red-300/40 dark:hover:border-red-300/50'
          : 'bg-sinbad-100 hover:bg-sinbad-50 active:bg-sinbad-100 dark:bg-sinbad-700 dark:hover:bg-sinbad-600 dark:active:bg-sinbad-500 dark:border-sinbad-600 dark:hover:border-sinbad-500',
        classes,
      )}
      onClick={onClick}
    >
      <Icon
        aria-hidden="true"
        size={size}
        className={cn(
          isDelete
            ? 'text-jaffa-700 dark:text-red-300/90'
            : 'text-sky-700 dark:text-shakespeare-300',
          className,
        )}
      />
    </button>
  )
}
