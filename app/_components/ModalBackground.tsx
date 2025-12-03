import classNames from 'classnames'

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
    <div
      className={classNames(
        'absolute top-0 left-0 flex items-center justify-center px-3 w-full h-dvh bg-neutral-900/80 z-50',
        className
      )}
      onClick={onClick}
    >
      {children}
    </div>
  )
}
