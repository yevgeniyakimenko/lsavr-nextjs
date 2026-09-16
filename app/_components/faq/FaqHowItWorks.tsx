'use client'

import { TabsContent } from '@/_components/ui/tabs'
import { cn } from '@/_lib/utils'

export interface FaqHowItWorksProps {
  value?: string
  className?: string
}

export function FaqHowItWorks({
  value = 'how-it-works',
  className,
}: FaqHowItWorksProps) {
  return (
    <TabsContent
      value={value}
      className={cn(
        'mt-4 space-y-4 text-sm text-shark-700 dark:text-shark-300 leading-relaxed focus-visible:outline-none',
        className,
      )}
    >
      <p>
        LSavr allows you to effortlessly share links between devices connected
        to the same home Wi-Fi network. Anyone on your local network can open
        LSavr in any modern web browser to view and share links instantly—no
        account creation or app installation is required.
      </p>
      <p>
        For added convenience, LSavr can also be installed as a web app on
        mobile devices. Installing the app integrates LSavr into your
        device&apos;s native sharing capabilities, making it easy to send links
        directly from other apps and browsers. If you are using an Apple device
        (such as an iPhone or iPad), refer to the Apple Share tab for details on
        setting up one-tap sharing.
      </p>
      <p>
        Home routers are occasionally reassigned a new IP address by internet
        service providers. To prevent an occasional change of your home
        router&apos;s IP address from disrupting access to your links, LSavr
        tags links with a device identifier. This ensures your devices continue
        to have access to your saved links seamlessly.
      </p>
      <p>
        Privacy is a top priority: IP addresses are never recorded or saved in
        our database. Instead, IP addresses are cryptographically hashed so that
        devices on the same Wi-Fi network can discover shared links without
        their real IP address ever being stored.
      </p>
    </TabsContent>
  )
}

export default FaqHowItWorks
