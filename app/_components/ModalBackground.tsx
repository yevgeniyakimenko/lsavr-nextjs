'use client'

import { useEffect, useRef } from 'react'
import { cn } from '@/_lib/utils'

const modalEscapeHandlers: Array<() => void> = []
let isListenerAttached = false

function onGlobalKeyDown(e: KeyboardEvent) {
  if (e.key === 'Escape' && modalEscapeHandlers.length > 0) {
    e.preventDefault()
    e.stopPropagation()
    const topHandler = modalEscapeHandlers[modalEscapeHandlers.length - 1]
    topHandler?.()
  }
}

export default function ModalBackground({
  children,
  className,
  onClick,
}: {
  children?: React.ReactNode
  className?: string
  onClick?: (e: React.MouseEvent<HTMLDivElement, MouseEvent>) => void
}) {
  const onClickRef = useRef(onClick)
  onClickRef.current = onClick

  useEffect(() => {
    const handler = () => {
      onClickRef.current?.(
        new MouseEvent('click') as unknown as React.MouseEvent<
          HTMLDivElement,
          MouseEvent
        >,
      )
    }

    modalEscapeHandlers.push(handler)
    if (!isListenerAttached && typeof window !== 'undefined') {
      window.addEventListener('keydown', onGlobalKeyDown)
      isListenerAttached = true
    }

    return () => {
      const index = modalEscapeHandlers.lastIndexOf(handler)
      if (index !== -1) {
        modalEscapeHandlers.splice(index, 1)
      }
      if (modalEscapeHandlers.length === 0 && typeof window !== 'undefined') {
        window.removeEventListener('keydown', onGlobalKeyDown)
        isListenerAttached = false
      }
    }
  }, [])

  return (
    <div
      className={cn(
        'fixed inset-0 z-50 flex items-center justify-center px-3 w-full h-dvh pointer-events-none',
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="fixed inset-0 bg-neutral-900/80 pointer-events-auto"
        onClick={onClick}
      />
      <div className="relative z-10 w-full flex justify-center pointer-events-none [&>*]:pointer-events-auto">
        {children}
      </div>
    </div>
  )
}
