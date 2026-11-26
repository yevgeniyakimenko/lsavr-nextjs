'use client'

import * as TabsPrimitive from '@radix-ui/react-tabs'
import * as React from 'react'

import { cn } from '@/_lib/utils'

// Panels need the selected value to set hidden="until-found" themselves, and a
// way to select their tab when find-in-page reveals them
const TabsSelectionContext = React.createContext<{
  value: string | undefined
  select: (value: string) => void
}>({ value: undefined, select: () => {} })

const Tabs = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Root>
>(({ value: valueProp, defaultValue, onValueChange, ...props }, ref) => {
  const [uncontrolledValue, setUncontrolledValue] = React.useState(defaultValue)
  const isControlled = valueProp !== undefined
  const value = isControlled ? valueProp : uncontrolledValue

  const onValueChangeRef = React.useRef(onValueChange)
  onValueChangeRef.current = onValueChange
  const select = React.useCallback(
    (next: string) => {
      if (!isControlled) setUncontrolledValue(next)
      onValueChangeRef.current?.(next)
    },
    [isControlled],
  )
  const selection = React.useMemo(() => ({ value, select }), [value, select])

  return (
    <TabsSelectionContext value={selection}>
      <TabsPrimitive.Root
        ref={ref}
        value={value}
        onValueChange={select}
        {...props}
      />
    </TabsSelectionContext>
  )
})
Tabs.displayName = TabsPrimitive.Root.displayName

const TabsList = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.List>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.List
    ref={ref}
    className={cn(
      'inline-flex min-h-9 items-center justify-start rounded-lg bg-shark-100 p-1 text-shark-600 dark:bg-shark-900 dark:text-shark-300',
      className,
    )}
    {...props}
  />
))
TabsList.displayName = TabsPrimitive.List.displayName

const TabsTrigger = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Trigger
    ref={ref}
    className={cn(
      // focus-visible:z-10 keeps the outline above a later selected sibling's background
      'relative inline-flex min-h-6 shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-md px-3 py-1 text-sm transition-[color,background-color] not-aria-selected:hover:bg-shark-200/60 not-aria-selected:hover:text-shark-900 focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-shark-950 disabled:pointer-events-none disabled:opacity-50 dark:not-aria-selected:hover:bg-shark-800/60 dark:not-aria-selected:hover:text-shark-100 dark:focus-visible:outline-shark-300',
      // Selected state: styled from aria-selected so it can't disagree with the accessible state, with an underline so it isn't conveyed by color alone and survives forced colors mode (which drops backgrounds and shadows)
      'aria-selected:bg-white aria-selected:text-sinbad-600 aria-selected:shadow-xs aria-selected:after:pointer-events-none aria-selected:after:absolute aria-selected:after:inset-x-3 aria-selected:after:bottom-0.5 aria-selected:after:border-b-2 aria-selected:after:border-current dark:aria-selected:bg-shark-800 dark:aria-selected:text-sinbad-300',
      className,
    )}
    {...props}
  />
))
TabsTrigger.displayName = TabsPrimitive.Trigger.displayName

const TabsContent = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content>
>(({ className, children, value, ...props }, forwardedRef) => {
  const selection = React.useContext(TabsSelectionContext)
  const isSelected = value === selection.value
  const panelRef = React.useRef<HTMLDivElement>(null)
  const selectRef = React.useRef(selection.select)
  selectRef.current = selection.select

  const ref = React.useCallback(
    (node: HTMLDivElement | null) => {
      panelRef.current = node
      if (typeof forwardedRef === 'function') forwardedRef(node)
      else if (forwardedRef) forwardedRef.current = node
    },
    [forwardedRef],
  )

  // React only renders hidden as a boolean, so upgrade unselected panels to
  // until-found before paint: their text stays findable with find-in-page.
  // Browsers without support treat the value as plain hidden.
  React.useLayoutEffect(() => {
    if (!isSelected) panelRef.current?.setAttribute('hidden', 'until-found')
  }, [isSelected])

  // Find-in-page reveals a matching panel itself; select its tab to match
  React.useEffect(() => {
    const panel = panelRef.current
    if (!panel) return
    const handleBeforeMatch = () => selectRef.current(value)
    panel.addEventListener('beforematch', handleBeforeMatch)
    return () => panel.removeEventListener('beforematch', handleBeforeMatch)
  }, [value])

  return (
    <TabsPrimitive.Content
      ref={ref}
      value={value}
      // Keep every panel in the DOM so its content can be found
      forceMount
      // The boolean in the initial markup; upgraded to until-found above
      hidden={!isSelected}
      // Hidden panels must not stay in the tab order
      tabIndex={isSelected ? 0 : undefined}
      className={cn(
        // Inset outline: panels usually fill a scroll container, which would clip an outer ring
        'text-sm leading-relaxed text-shark-700 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-shark-950 dark:text-shark-300 dark:focus-visible:outline-shark-300',
        className,
      )}
      {...props}
    >
      {/* Spacing lives on a child: until-found only hides the panel's contents,
          so margin or padding on the panel would leave an empty strip per hidden panel */}
      <div className="pt-4 space-y-4">{children}</div>
    </TabsPrimitive.Content>
  )
})
TabsContent.displayName = TabsPrimitive.Content.displayName

export { Tabs, TabsContent, TabsList, TabsTrigger }
