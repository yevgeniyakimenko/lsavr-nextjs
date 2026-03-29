import { cn } from '@/_lib/utils'

export default function ModalBackground({
  children,
  className,
  onClick,
}: {
  children?: React.ReactNode
  className?: string
  onClick?: (e: React.MouseEvent<HTMLDivElement, MouseEvent>) => void
}) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: This backdrop contains interactive children and cannot be a semantic button.
    <div
      className={cn(
        'absolute top-0 left-0 flex items-center justify-center px-3 w-full h-dvh bg-neutral-900/80 z-50',
        className,
      )}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          onClick?.(
            e as unknown as React.MouseEvent<HTMLDivElement, MouseEvent>,
          )
        }
      }}
      role="button"
      tabIndex={0}
    >
      {children}
    </div>
  )
}
