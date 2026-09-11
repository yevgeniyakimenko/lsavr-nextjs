import './globals.css'
import type { Metadata, Viewport } from 'next'
import { Ubuntu } from 'next/font/google'
import ServiceWorkerRegister from '@/_components/ServiceWorkerRegister'

const ubuntu = Ubuntu({
  weight: ['300', '400', '500', '700'],
  subsets: ['latin', 'cyrillic'],
  preload: true,
})

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#3b9185' },
    { media: '(prefers-color-scheme: dark)', color: '#232326' },
  ],
  width: 'device-width',
  initialScale: 1,
}

export const metadata: Metadata = {
  title: 'LSavr - Link Saver',
  description: 'Save and share links on your home WiFi',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'LSavr',
  },
  icons: {
    icon: '/icon.svg',
    apple: '/icons/icon-192.png',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={ubuntu.className}>
        <ServiceWorkerRegister />
        {children}
      </body>
    </html>
  )
}
