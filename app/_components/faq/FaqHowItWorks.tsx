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
  const hasLinks = links.length > 0

  return (
    <TabsContent value={value}>
      <p>
        LSavr lets you share links between your own devices. Open LSavr in any
        modern web browser and start saving links—no account creation or app
        installation is required. To see the same links on another phone,
        tablet, or computer, link the devices: on the new device, choose{' '}
        <strong>Link a device</strong> &rarr;{' '}
        <strong>This is the new device</strong>, then approve the code it shows
        on a device that already has your links. Links saved on the new device
        are copied into the shared list.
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
        Each browser keeps a random device identifier, and linked devices share
        the same one. Your links belong to that identifier, not to your Wi-Fi
        network, so they stay with you when your router&apos;s IP address
        changes or when you switch to mobile data. Treat the identifier like a
        password: anyone who has it can see and change your links.
      </p>
      <p>
        Privacy is a top priority: IP addresses are never recorded or saved in
        our database. LSavr keeps only a cryptographic hash of the address, and
        uses it for two things. The first is suggesting that you link a new
        browser that appears on a network where LSavr is already in use. That
        suggestion never gives access to anyone&apos;s links—only an approval
        from one of your own devices does. The second is limiting how many
        requests one network can make, to prevent abuse; these request counts
        are deleted within minutes.
      </p>
      <p>
        Because LSavr does not require user accounts, your links live only with
        your linked devices: if you clear site data on every one of them, they
        cannot be recovered. If you ever want to preserve a personal copy or
        import your collection into a spreadsheet like Excel or Google Sheets,
        you can export them:{' '}
        <button
          type="button"
          onClick={() => exportLinksToTsv(links)}
          disabled={!hasLinks}
          className="text-sinbad-600 dark:text-sinbad-400 underline hover:text-sinbad-700 dark:hover:text-sinbad-300 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:text-sinbad-600 dark:disabled:hover:text-sinbad-400"
        >
          download your links as a tab-separated table
        </button>
        {hasLinks ? '.' : ' (no links to export yet).'}
      </p>
    </TabsContent>
  )
}

export default FaqHowItWorks
