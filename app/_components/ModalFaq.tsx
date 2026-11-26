'use client'

import { useEffect, useRef, useState } from 'react'
import { BsUpcScan } from 'react-icons/bs'
import { IoClose } from 'react-icons/io5'
import {
  RiAppleFill,
  RiQuestionLine,
  RiStackLine,
  RiUserLine,
  RiWifiLine,
} from 'react-icons/ri'
import { Tabs, TabsList, TabsTrigger } from '@/_components/ui/tabs'
import { cn } from '@/_lib/utils'
import type Link from '@/_types/Link'
import {
  FaqAppleShare,
  FaqAuthor,
  FaqHowItWorks,
  FaqLinkScanning,
  FaqTechnologies,
} from './faq'

export const FAQ_TITLE_ID = 'faq-modal-title'

export default function ModalFaq({
  onClose,
  deviceId,
  links = [],
}: {
  onClose: () => void
  deviceId?: string
  links?: Link[]
}) {
  const [tab, setTab] = useState('how-it-works')
  const tabListRef = useRef<HTMLDivElement>(null)

  // Keep the selected tab fully visible in the scrolling tablist. container:
  // 'nearest' scrolls only the tablist, not the dialog; browsers without it
  // ignore the option.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs on every selection change
  useEffect(() => {
    tabListRef.current
      ?.querySelector('[role="tab"][aria-selected="true"]')
      ?.scrollIntoView({
        block: 'nearest',
        inline: 'nearest',
        container: 'nearest',
      } as ScrollIntoViewOptions)
  }, [tab])

  return (
    <div
      className={cn(
        'relative grow max-w-3xl overflow-y-auto rounded-lg p-6 lg:p-8',
        'bg-shark-50 dark:bg-shark-950',
        'shadow-lg dark:shadow-none shadow-shark-950',
        'text-shark-900 dark:text-shark-100',
        'border border-shark-200 dark:border-shark-800',
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <RiQuestionLine
            aria-hidden="true"
            className="text-2xl text-sinbad-500 shrink-0"
          />
          <h1 id={FAQ_TITLE_ID} className="text-xl font-semibold text-balance">
            Frequently Asked Questions
          </h1>
        </div>
        <button
          type="button"
          data-autofocus
          onClick={onClose}
          className={cn(
            'inline-flex shrink-0 items-center justify-center p-1 rounded-md cursor-pointer',
            'pointer-coarse:min-w-11 pointer-coarse:min-h-11',
            'text-shark-500 hover:text-shark-900 dark:hover:text-shark-100',
          )}
          aria-label="Close dialog"
        >
          <IoClose aria-hidden="true" size={24} />
        </button>
      </div>

      <Tabs value={tab} onValueChange={setTab} className="mt-4 w-full">
        {/* The tablist is its own horizontal scroller, so tabs stay on one row */}
        <TabsList
          ref={tabListRef}
          aria-label="FAQ topics"
          className="scroll-fade-x flex w-full justify-start gap-1"
        >
          <TabsTrigger value="how-it-works" className="gap-1.5">
            <RiWifiLine aria-hidden="true" className="text-sm" />
            <span>How It Works</span>
          </TabsTrigger>
          <TabsTrigger value="link-scanning" className="gap-1.5">
            <BsUpcScan aria-hidden="true" className="text-sm" />
            <span>Link Scanning</span>
          </TabsTrigger>
          <TabsTrigger value="apple-share" className="gap-1.5">
            <RiAppleFill
              aria-hidden="true"
              className="text-base mb-0.5 -mr-0.5"
            />
            <span>Apple Share</span>
          </TabsTrigger>
          <TabsTrigger value="technologies" className="gap-1.5">
            <RiStackLine aria-hidden="true" className="text-sm" />
            <span>Technologies</span>
          </TabsTrigger>
          <TabsTrigger value="author" className="gap-1.5">
            <RiUserLine aria-hidden="true" className="text-sm" />
            <span>Author</span>
          </TabsTrigger>
        </TabsList>

        <div className="max-h-[min(60dvh,31.25rem)] min-h-[min(60dvh,31.25rem)] overflow-y-auto">
          <FaqHowItWorks links={links} />
          <FaqLinkScanning />
          <FaqAppleShare deviceId={deviceId} />
          <FaqTechnologies />
          <FaqAuthor />
        </div>
      </Tabs>
    </div>
  )
}

export { ModalFaq }
