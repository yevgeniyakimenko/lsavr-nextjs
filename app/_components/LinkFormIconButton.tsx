import { IoClose } from 'react-icons/io5'
import { cn } from '@/_lib/utils'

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
  return (
    <button
      type="button"
      disabled={isLoading}
      className={cn(
        'opacity-60 flex items-center justify-center rounded-sm min-w-[34px] p-2',
        'shadow-xs shadow-shark-600 dark:shadow-none',
        'bg-white dark:bg-shark-900 dark:border dark:border-shark-900',
        classes,
        isLoading
          ? 'cursor-not-allowed opacity-40'
          : 'cursor-pointer hover:opacity-100 active:bg-shark-50 dark:hover:bg-shark-800 dark:active:bg-shark-400',
      )}
      onClick={onClick}
      title={icon}
    >
      {icon === 'close' && <IoClose size={18} />}
    </button>
  )
}

type FormIconButtonType = 'close'
