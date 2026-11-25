'use client'

import * as TabsPrimitive from '@radix-ui/react-tabs'
import * as React from 'react'

import { cn } from '@/_lib/utils'

const Tabs = TabsPrimitive.Root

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
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Content
    ref={ref}
    className={cn(
      // Inset outline: panels usually fill a scroll container, which would clip an outer ring
      'mt-4 space-y-4 text-sm leading-relaxed text-shark-700 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-shark-950 dark:text-shark-300 dark:focus-visible:outline-shark-300',
      className,
    )}
    {...props}
  />
))
TabsContent.displayName = TabsPrimitive.Content.displayName

export { Tabs, TabsContent, TabsList, TabsTrigger }
