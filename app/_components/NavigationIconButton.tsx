import { cn } from '@/_lib/utils'

export default function NavigationIconButton({
  label,
  describedBy,
  onClick,
  classes = '',
  disabled = false,
  children,
}: {
  /** Accessible name and tooltip of the icon-only button */
  label: string
  /** Id of the element that adds context, such as why the button is disabled */
  describedBy?: string
  onClick: () => void
  classes?: string
  /**
   * Marks the button with aria-disabled instead of disabled, so it stays in
   * the focus order and users can find out that it is unavailable
   */
  disabled?: boolean
  /** Decorative icon; hide it from assistive technology with aria-hidden */
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-describedby={describedBy}
      aria-disabled={disabled || undefined}
      title={label}
      className={cn(
        'flex items-center justify-center rounded-sm min-h-8 min-w-8 cursor-pointer',
        'opacity-70 bg-white shadow-xs dark:shadow-none shadow-shark-500',
        'dark:bg-shark-500',
        // A transparent border becomes visible in forced colors mode, which
        // would otherwise leave the button without an edge
        'border border-transparent dark:border-shark-400',
        // Opacity also fades the outline, so lift it while focused to keep the
        // focus ring at 3:1 contrast, including on the aria-disabled button
        'focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-shark-950 dark:focus-visible:outline-shark-200',
        // Fade only the icon, so the button's own opacity stays free for the
        // focus override above
        'aria-disabled:cursor-not-allowed aria-disabled:*:opacity-50',
        'forced-colors:aria-disabled:border-[GrayText] forced-colors:aria-disabled:text-[GrayText]',
        'not-aria-disabled:hover:opacity-100 not-aria-disabled:hover:shadow-shark-700',
        'not-aria-disabled:active:bg-shark-50 dark:not-aria-disabled:active:bg-shark-400',
        classes,
      )}
      onClick={() => {
        if (!disabled) onClick()
      }}
    >
      {children}
    </button>
  )
}
