'use client'

import { TabsContent } from '@/_components/ui/tabs'

export interface FaqAuthorProps {
  value?: string
}

export function FaqAuthor({ value = 'author' }: FaqAuthorProps) {
  return (
    <TabsContent value={value}>
      <p>LSavr was created and developed by Yevgeniy Akimenko.</p>
      <p>
        To learn more about other projects, background, and get in touch, visit
        the personal portfolio website{' '}
        <a
          href="https://yevgeniy-akimenko.ca/"
          target="_blank"
          rel="noopener noreferrer"
          className="text-sinbad-600 dark:text-sinbad-400 underline hover:text-sinbad-700 dark:hover:text-sinbad-300"
        >
          yevgeniy-akimenko.ca
        </a>
        .
      </p>
    </TabsContent>
  )
}

export default FaqAuthor
