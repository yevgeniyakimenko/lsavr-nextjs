'use client'

import { TabsContent } from '@/_components/ui/tabs'
import { cn } from '@/_lib/utils'

export interface FaqLinkScanningProps {
  value?: string
  className?: string
}

export function FaqLinkScanning({
  value = 'link-scanning',
  className,
}: FaqLinkScanningProps) {
  return (
    <TabsContent
      value={value}
      className={cn(
        'mt-4 space-y-4 text-sm text-shark-700 dark:text-shark-300 leading-relaxed focus-visible:outline-none',
        className,
      )}
    >
      <p>
        LSavr allows you to quickly capture and save links by using your
        device&apos;s camera or uploading an image. Privacy is fundamental to
        this feature: when using the camera, no data or images are sent to any
        remote server. All link recognition and processing happens entirely on
        your device directly within your browser.
      </p>
      <p>
        When you point your camera or supply an image, the scanner first looks
        for QR codes or barcodes. It utilizes the browser&apos;s native{' '}
        <a
          href="https://developer.mozilla.org/en-US/docs/Web/API/Barcode_Detection_API"
          target="_blank"
          rel="noopener noreferrer"
          className="text-sinbad-600 dark:text-sinbad-400 underline hover:text-sinbad-700 dark:hover:text-sinbad-300"
        >
          Barcode Detection API
        </a>{' '}
        when available, with a fallback to the open-source{' '}
        <a
          href="https://github.com/mebjas/html5-qrcode"
          target="_blank"
          rel="noopener noreferrer"
          className="text-sinbad-600 dark:text-sinbad-400 underline hover:text-sinbad-700 dark:hover:text-sinbad-300"
        >
          html5-qrcode
        </a>{' '}
        library. If a barcode containing a URL is identified, it is extracted
        immediately.
      </p>
      <p>
        If no barcode or QR code is present, a neural network is used for text
        links to detect and recognize printed URLs through Optical Character
        Recognition (OCR). This deep learning model runs locally in your browser
        via WebAssembly, powered by{' '}
        <a
          href="https://github.com/PT-Perkasa-Pilar-Utama/ppu-paddle-ocr#ppu-paddle-ocr"
          target="_blank"
          rel="noopener noreferrer"
          className="text-sinbad-600 dark:text-sinbad-400 underline hover:text-sinbad-700 dark:hover:text-sinbad-300"
        >
          ppu-paddle-ocr
        </a>{' '}
        and{' '}
        <a
          href="https://onnxruntime.ai/"
          target="_blank"
          rel="noopener noreferrer"
          className="text-sinbad-600 dark:text-sinbad-400 underline hover:text-sinbad-700 dark:hover:text-sinbad-300"
        >
          ONNX Runtime Web
        </a>
        . This enables fast, secure recognition without your video or image feed
        ever leaving your device.
      </p>
    </TabsContent>
  )
}

export default FaqLinkScanning
