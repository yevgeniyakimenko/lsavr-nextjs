'use client'

import { useEffect, useState } from 'react'
import QRCode from 'react-qr-code'
import { cn } from '@/_lib/utils'

export default function ModalGeneratedQR({
  text,
  onClose,
}: {
  text: string
  onClose: () => void
}) {
  const [size, setSize] = useState(280)

  useEffect(() => {
    const updateSize = () => {
      const width = window.innerWidth
      setSize(width < 364 ? Math.max(width - 64, 160) : 360)
    }

    updateSize()
    window.addEventListener('resize', updateSize)
    return () => window.removeEventListener('resize', updateSize)
  }, [])

  return (
    // biome-ignore lint/a11y/useSemanticElements: This modal content can be clicked to close and contains no other buttons, but is used inside a backdrop.
    <div
      className={cn(
        'relative max-w-full lg:max-w-3xl rounded-lg p-8 flex gap-x-4',
        'bg-shark-50',
        'shadow-xs dark:shadow-none shadow-shark-400',
      )}
      onClick={(e) => {
        e.stopPropagation()
        onClose()
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          e.stopPropagation()
          onClose()
        }
      }}
      role="button"
      tabIndex={0}
      aria-label="Close QR code"
    >
      <QRCode value={text} size={size} fgColor="#232326" bgColor="#f7f7f8" />
    </div>
  )
}
