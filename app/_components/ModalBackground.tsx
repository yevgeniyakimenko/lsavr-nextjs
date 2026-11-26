'use client'

import { useLayoutEffect, useRef } from 'react'
import { cn } from '@/_lib/utils'

// The dialog is its own scroller, and pointer events on its scrollbar target
// the dialog too; only presses in its content area count as outside the panel
const isInContentArea = (e: PointerEvent, el: Element) => {
  const r = el.getBoundingClientRect()
  return (
    e.clientX < r.left + el.clientLeft + el.clientWidth &&
    e.clientY < r.top + el.clientTop + el.clientHeight
  )
}

/**
 * Native modal <dialog> opened with showModal(): the browser makes the page
 * inert, contains focus, stacks nested modals in the top layer, handles Esc and
 * the back gesture, and returns focus to the invoker on close.
 *
 * The owner controls visibility by mounting and unmounting this component, so
 * close requests are cancelled and forwarded to `onClose`. While `canClose` is
 * false (for example during a save) the dialog only closes from code, and is
 * reopened if the browser closes it anyway.
 *
 * React applies `autoFocus` before the dialog is shown, when its content is not
 * yet focusable, so mark the initial control with `data-autofocus` instead.
 */
export default function ModalBackground({
  children,
  className,
  onClose,
  canClose = true,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
}: {
  children?: React.ReactNode
  className?: string
  onClose?: () => void
  canClose?: boolean
  'aria-label'?: string
  'aria-labelledby'?: string
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  const canCloseRef = useRef(canClose)
  canCloseRef.current = canClose

  // Layout effect: its cleanup runs before React removes the node, so close()
  // can still return focus to the element that opened the dialog.
  useLayoutEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    let pressedOnDialog = false

    // Esc and the back gesture arrive as `cancel`
    const handleCancel = (e: Event) => {
      e.preventDefault()
      onCloseRef.current?.()
    }
    // Reached only when the browser refuses to cancel (repeated Esc without
    // user activation). `close` is dispatched asynchronously, so skip a stale
    // one from a cleanup close() followed by a reopen (Strict Mode remounts).
    const handleClose = () => {
      if (dialog.open) return
      if (canCloseRef.current) {
        onCloseRef.current?.()
      } else {
        // The owner still shows this modal; don't leave it mounted but hidden
        dialog.showModal()
      }
    }
    // The dialog spans the viewport around its panel, so clicks beside the
    // panel target the dialog itself. Requiring both the press and the release
    // there keeps a text selection that ends outside the panel from closing it.
    // No backdrop is exposed, so native closedby="any" could not handle these.
    const isPanelOutside = (e: PointerEvent) =>
      e.target === dialog && isInContentArea(e, dialog)
    const handlePointerDown = (e: PointerEvent) => {
      pressedOnDialog = isPanelOutside(e)
    }
    const handlePointerUp = (e: PointerEvent) => {
      const isOutsideClick = pressedOnDialog && isPanelOutside(e)
      pressedOnDialog = false
      if (isOutsideClick) onCloseRef.current?.()
    }

    dialog.addEventListener('cancel', handleCancel)
    dialog.addEventListener('close', handleClose)
    dialog.addEventListener('pointerdown', handlePointerDown)
    dialog.addEventListener('pointerup', handlePointerUp)

    if (!dialog.open) dialog.showModal()
    dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus()

    return () => {
      dialog.removeEventListener('cancel', handleCancel)
      dialog.removeEventListener('close', handleClose)
      dialog.removeEventListener('pointerdown', handlePointerDown)
      dialog.removeEventListener('pointerup', handlePointerUp)
      if (dialog.open) dialog.close()
    }
  }, [])

  return (
    <dialog
      ref={dialogRef}
      // While busy, Chrome and Firefox stop treating Esc as a close request
      closedby={canClose ? 'closerequest' : 'none'}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      className={cn(
        // Reset UA dialog box styles and span the viewport like the old overlay
        'fixed inset-0 m-0 size-full max-h-none max-w-none p-3 border-0 bg-transparent text-inherit',
        // Scroll tall content (enlarged text) with safe centering instead of clipping it
        'open:flex justify-center items-center-safe overflow-y-auto',
        // Keep scroll gestures in the dialog and over the backdrop from reaching the page
        'overscroll-contain',
        'backdrop:bg-neutral-900/80 backdrop:overflow-hidden backdrop:overscroll-contain',
        className,
      )}
    >
      {children}
    </dialog>
  )
}
