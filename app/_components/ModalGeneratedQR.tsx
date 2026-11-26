'use client'

import { useId } from 'react'
import QRCode from 'react-qr-code'
import { cn } from '@/_lib/utils'

export default function ModalGeneratedQR({
  text,
  onClose,
}: {
  text: string
  onClose: () => void
}) {
  const descriptionId = useId()

  return (
    // The whole code is the close control, as it was before; a native button
    // brings Enter/Space activation and focus without custom key handling.
    <button
      type="button"
      data-autofocus
      onClick={onClose}
      aria-label="Close QR code"
      aria-describedby={descriptionId}
      className={cn(
        // min-w-0 lets the panel shrink below the code's width in the dialog's flex row
        'min-w-0 max-w-full rounded-lg cursor-pointer',
        'shadow-xs dark:shadow-none shadow-shark-400',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-shark-950 dark:focus-visible:outline-shark-300',
      )}
    >
      {/* The code's colors and the light quiet zone around it (the SVG has no
          margin) are what make it scannable, so forced colors mode must not
          replace them; the button keeps system colors for its focus ring. */}
      <span className="block rounded-lg p-8 bg-shark-50 forced-color-adjust-none">
        {/* Sized in CSS from the available width; the viewBox keeps it square */}
        <QRCode
          value={text}
          size={360}
          fgColor="#232326"
          bgColor="#f7f7f8"
          aria-hidden="true"
          className="block w-90 max-w-full h-auto"
        />
      </span>
      <span id={descriptionId} className="sr-only">
        QR code for {text}
      </span>
    </button>
  )
}
