'use client'

import { CheckIcon } from '@radix-ui/react-icons'
import * as RadioGroupPrimitive from '@radix-ui/react-radio-group'
import * as React from 'react'

import { cn } from '@/_lib/utils'

const RadioGroup = React.forwardRef<
  React.ElementRef<typeof RadioGroupPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Root>
>(({ className, ...props }, ref) => {
  return (
    <RadioGroupPrimitive.Root
      className={cn('grid gap-2', className)}
      {...props}
      ref={ref}
    />
  )
})
RadioGroup.displayName = RadioGroupPrimitive.Root.displayName

const RadioGroupItem = React.forwardRef<
  React.ElementRef<typeof RadioGroupPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Item>
>(({ className, ...props }, ref) => {
  return (
    <RadioGroupPrimitive.Item
      ref={ref}
      className={cn(
        // `peer` lets a following Label pick up the disabled state via peer-disabled:*
        'peer relative aspect-square size-4 shrink-0 cursor-pointer rounded-full border border-shark-900 text-shark-900 shadow-sm transition-[border-color] hover:border-shark-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-shark-950 disabled:cursor-not-allowed disabled:opacity-50 dark:border-shark-50 dark:text-shark-50 dark:hover:border-shark-300 dark:focus-visible:outline-shark-300',
        // Invisible hit area expands the control to a 24px target (WCAG 2.5.8) without changing its look: the 14px padding box (16px minus the 1px border) plus 5px on each side
        'after:absolute after:-inset-[5px] after:rounded-full',
        className,
      )}
      {...props}
    >
      <RadioGroupPrimitive.Indicator className="flex items-center justify-center">
        <CheckIcon aria-hidden="true" className="size-3.5" />
      </RadioGroupPrimitive.Indicator>
    </RadioGroupPrimitive.Item>
  )
})
RadioGroupItem.displayName = RadioGroupPrimitive.Item.displayName

export { RadioGroup, RadioGroupItem }
