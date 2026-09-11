import { cn } from '@/_lib/utils'

export default function NavigationIconButton({
  onClick = () => {},
  classes = '',
  disabled = false,
  title = '',
  children,
}: {
  onClick?: () => void
  classes?: string
  disabled?: boolean
  title?: string
  children?: React.ReactNode
}) {
  return (
    <button
      type="button"
      className={cn(
        'flex items-center justify-center rounded-sm cursor-pointer',
        'opacity-70 hover:opacity-100',
        'bg-white active:bg-shark-50',
        'shadow-xs dark:shadow-none shadow-shark-500 hover:shadow-shark-700',
        'dark:bg-shark-500 dark:hover:bg-shark-500 dark:active:bg-shark-400',
        'dark:border dark:border-shark-400',
        classes,
      )}
      onClick={onClick}
      disabled={disabled}
      title={title}
      aria-label={title || undefined}
    >
      {children}
    </button>
  )
}
