export default function ModalBackground({
  children,
  onClick,
}: {
  children: React.ReactNode
  onClick: () => void
}) {
  return (
    <div
      className="absolute top-0 left-0 flex items-start sm:items-center justify-center w-full h-screen pt-12 sm:pt-0 bg-black bg-opacity-80 z-50"
      onClick={onClick}
    >
      {children}
    </div>
  )
}
