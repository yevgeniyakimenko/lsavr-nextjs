'use client'

import { BsUpcScan } from 'react-icons/bs'
import { FaApple } from 'react-icons/fa'
import { IoClose } from 'react-icons/io5'
import { RiQuestionLine, RiWifiLine } from 'react-icons/ri'
import { Tabs, TabsList, TabsTrigger } from '@/_components/ui/tabs'
import { cn } from '@/_lib/utils'
import { FaqAppleShare, FaqHowItWorks, FaqLinkScanning } from './faq'

export default function ModalFaq({
  onClose,
  deviceId,
}: {
  onClose: () => void
  deviceId?: string
}) {
  return (
    <div
      className={cn(
        'relative grow max-w-2xl max-h-[90vh] overflow-y-auto rounded-lg p-6 lg:p-8',
        'bg-shark-50 dark:bg-shark-950',
        'shadow-lg dark:shadow-none shadow-shark-400',
        'text-shark-900 dark:text-shark-100',
        'border border-shark-200 dark:border-shark-800',
      )}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        if (e.key === 'Escape') return
        e.stopPropagation()
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="faq-modal-title"
    >
      <div className="flex items-center justify-between pb-4 border-b border-shark-200 dark:border-shark-800">
        <div className="flex items-center gap-2">
          <RiQuestionLine className="text-2xl text-sinbad-500 shrink-0" />
          <h2 id="faq-modal-title" className="text-xl font-semibold">
            Frequently Asked Questions
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded-md text-shark-500 hover:text-shark-900 dark:hover:text-shark-100 cursor-pointer"
          aria-label="Close dialog"
        >
          <IoClose size={24} />
        </button>
      </div>

      <Tabs defaultValue="how-it-works" className="mt-4 w-full">
        <div className="w-full overflow-x-auto pb-1 scrollbar-thin [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-shark-300 dark:[&::-webkit-scrollbar-thumb]:bg-shark-700">
          <TabsList className="inline-flex h-9 w-max min-w-full justify-start gap-1">
            <TabsTrigger
              value="how-it-works"
              className="flex items-center gap-1.5 shrink-0"
            >
              <RiWifiLine className="text-sm" />
              <span>How It Works</span>
            </TabsTrigger>
            <TabsTrigger
              value="link-scanning"
              className="flex items-center gap-1.5 shrink-0"
            >
              <BsUpcScan className="text-sm" />
              <span>Link Scanning</span>
            </TabsTrigger>
            <TabsTrigger
              value="apple-share"
              className="flex items-center gap-1.5 shrink-0"
            >
              <FaApple className="text-sm" />
              <span>Apple Share</span>
            </TabsTrigger>
          </TabsList>
        </div>

        <FaqHowItWorks />
        <FaqLinkScanning />
        <FaqAppleShare deviceId={deviceId} />
      </Tabs>

      <div className="mt-6 flex justify-end">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-md bg-sinbad-500 hover:bg-sinbad-600 text-white font-medium text-sm cursor-pointer transition-colors"
        >
          Got it
        </button>
      </div>
    </div>
  )
}

export { ModalFaq }
