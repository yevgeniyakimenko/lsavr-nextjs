export default function ModalBackground({
  children,
  onClick,
}: {
  children: React.ReactNode
  onClick: () => void
}) {
  return (
    <div
      className='absolute top-0 left-0 flex items-center justify-center w-full h-dvh bg-neutral-900/80 z-50'
      onClick={onClick}
    >
      {children}
    </div>
  )
}
