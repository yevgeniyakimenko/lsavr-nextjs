'use client'

import { TabsContent } from '@/_components/ui/tabs'
import { exportLinksToTsv } from '@/_lib/utils/export'
import type Link from '@/_types/Link'

export interface FaqHowItWorksProps {
  value?: string
  links?: Link[]
}

export function FaqHowItWorks({
  value = 'how-it-works',
  links = [],
}: FaqHowItWorksProps) {
  return (
    <TabsContent value={value}>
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
        Need to quickly beam a link to a phone, tablet, or guest device? Each
        saved link features a QR code button. Clicking it instantly displays the
        link as a scannable QR code on your screen, allowing anyone nearby to
        open the URL with their camera without typing or pairing devices.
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
      <p>
        Because LSavr does not require user accounts, your links reside with
        your local network session. If you ever want to preserve a personal copy
        or import your collection into a spreadsheet like Excel or Google
        Sheets, you can export them. To download your links as a tab-separated
        table,{' '}
        <button
          type="button"
          onClick={() => exportLinksToTsv(links)}
          disabled={links.length === 0}
          title={
            links.length === 0
              ? 'No links to export'
              : 'Save all links as a tab-separated CSV table'
          }
          aria-label="Save all links as a tab-separated CSV table"
          className="text-sinbad-600 dark:text-sinbad-400 underline hover:text-sinbad-700 dark:hover:text-sinbad-300 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          click here
        </button>
        .
      </p>
    </TabsContent>
  )
}

export default FaqHowItWorks
