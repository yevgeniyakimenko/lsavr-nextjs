import { cn } from '@/_lib/utils'

/** Keyboard focus outline for controls on the regular light or dark surface */
export const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-shark-950 dark:focus-visible:outline-shark-300'

/**
 * Colors of the filled primary button. Callers add layout, cursor and focus
 * styles. Hover and active states skip aria-disabled buttons, which stay
 * focusable while busy.
 */
export const primaryButtonColors = cn(
  'text-white',
  // A transparent border becomes visible in forced colors mode, which drops
  // gradients and would leave the button without an edge
  'border border-transparent',
  // Every stop keeps white text at 4.5:1 or more
  'bg-linear-to-b from-sinbad-600 from-50% to-sinbad-700',
  'not-aria-disabled:hover:from-sinbad-700 not-aria-disabled:hover:to-sinbad-800',
  'not-aria-disabled:active:from-sinbad-800 not-aria-disabled:active:to-sinbad-900',
  'dark:from-sinbad-800 dark:from-50% dark:to-sinbad-900',
  'dark:not-aria-disabled:hover:from-sinbad-700 dark:not-aria-disabled:hover:to-sinbad-800',
  'dark:not-aria-disabled:active:from-sinbad-600 dark:not-aria-disabled:active:to-sinbad-700',
)
