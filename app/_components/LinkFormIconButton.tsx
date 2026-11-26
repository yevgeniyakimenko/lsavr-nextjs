import type { IconType } from 'react-icons'
import { IoClose } from 'react-icons/io5'
import { cn } from '@/_lib/utils'

type FormIconButtonType = 'close'

const ICONS: Record<FormIconButtonType, { Icon: IconType; label: string }> = {
  close: { Icon: IoClose, label: 'Close' },
}

export default function LinkFormIconButton({
  icon,
  classes = '',
  isLoading = false,
  onClick,
}: {
  icon: FormIconButtonType
  classes?: string
  isLoading?: boolean
  onClick: () => void
}) {
  const { Icon, label } = ICONS[icon]

  return (
    <button
      type="button"
      disabled={isLoading}
      aria-label={label}
      title={label}
      className={cn(
        'opacity-60 flex items-center justify-center rounded-sm min-w-[34px] p-2',
        'shadow-xs shadow-shark-600 dark:shadow-none',
        // A transparent border becomes visible in forced colors mode, which
        // would otherwise leave the button without an edge
        'bg-white dark:bg-shark-900 border border-transparent dark:border-shark-500',
        'cursor-pointer enabled:hover:opacity-100 enabled:active:bg-shark-50',
        'dark:enabled:hover:bg-shark-800 dark:enabled:active:bg-shark-400',
        'disabled:cursor-not-allowed disabled:opacity-40',
        classes,
      )}
      onClick={onClick}
    >
      <Icon aria-hidden="true" size={18} />
    </button>
  )
}
