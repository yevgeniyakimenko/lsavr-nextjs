import './globals.css'
import type { Metadata, Viewport } from 'next'
import { Ubuntu } from 'next/font/google'
import ServiceWorkerRegister from '@/_components/ServiceWorkerRegister'
import { cn } from '@/_lib/utils'

const ubuntu = Ubuntu({
  weight: ['300', '400', '500', '700'],
  subsets: ['latin', 'cyrillic'],
  preload: true,
  variable: '--font-ubuntu',
})

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#3b9185' },
    { media: '(prefers-color-scheme: dark)', color: '#232326' },
  ],
  // Tells the browser both schemes are supported before CSS loads, so the
  // canvas is not painted light first in dark mode
  colorScheme: 'light dark',
  width: 'device-width',
  initialScale: 1,
}

export const metadata: Metadata = {
  title: 'LSavr - Link Saver',
  description: 'Save links and share them between your devices',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'LSavr',
  },
  icons: {
    icon: '/icon.svg',
    apple: '/icons/icon-192.png',
  },
  // Opt into the OS text size setting; sizes are rem-based and the root font
  // size is left to the browser
  other: {
    'text-scale': 'scale',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    // color-scheme on the root themes the viewport scrollbar, form controls
    // and canvas. The document is the scroller, so the scroll padding keeps
    // focused items from scrolling under the sticky header.
    <html lang="en" className="scheme-light-dark scroll-pt-24">
      <body
        className={cn(
          ubuntu.variable,
          // next/font's variable lists Ubuntu and an Arial fallback tuned to
          // its metrics, so the swap does not shift layout; the generic
          // families cover systems without Arial. Its fallback option would
          // replace the tuned face instead.
          'font-[family-name:var(--font-ubuntu),system-ui,sans-serif]',
          // On body, so overscroll areas match the page
          'bg-white text-shark-900 dark:bg-shark-950 dark:text-shark-100',
        )}
      >
        <ServiceWorkerRegister />
        {children}
      </body>
    </html>
  )
}
