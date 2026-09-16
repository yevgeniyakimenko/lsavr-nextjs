'use client'

import { TabsContent } from '@/_components/ui/tabs'

export interface FaqTechnologiesProps {
  value?: string
}

export function FaqTechnologies({
  value = 'technologies',
}: FaqTechnologiesProps) {
  return (
    <TabsContent value={value}>
      <p>
        LSavr is engineered with a modern, privacy-first web stack focused on
        speed, reliability, and seamless link sharing across local networks.
      </p>
      <p>
        <strong>Frontend &amp; Framework:</strong> The core application is
        powered by{' '}
        <a
          href="https://nextjs.org/"
          target="_blank"
          rel="noopener noreferrer"
          className="text-sinbad-600 dark:text-sinbad-400 underline hover:text-sinbad-700 dark:hover:text-sinbad-300"
        >
          Next.js
        </a>{' '}
        and{' '}
        <a
          href="https://react.dev/"
          target="_blank"
          rel="noopener noreferrer"
          className="text-sinbad-600 dark:text-sinbad-400 underline hover:text-sinbad-700 dark:hover:text-sinbad-300"
        >
          React
        </a>
        , utilizing the App Router architecture for unified client navigation
        and backend API routes. The entire codebase is implemented in{' '}
        <a
          href="https://www.typescriptlang.org/"
          target="_blank"
          rel="noopener noreferrer"
          className="text-sinbad-600 dark:text-sinbad-400 underline hover:text-sinbad-700 dark:hover:text-sinbad-300"
        >
          TypeScript
        </a>
        , ensuring robust end-to-end type safety from database models to UI
        components.
      </p>
      <p>
        <strong>Styling &amp; UI Components:</strong> Visual styling is crafted
        with{' '}
        <a
          href="https://tailwindcss.com/"
          target="_blank"
          rel="noopener noreferrer"
          className="text-sinbad-600 dark:text-sinbad-400 underline hover:text-sinbad-700 dark:hover:text-sinbad-300"
        >
          Tailwind CSS
        </a>
        , providing a responsive interface with comprehensive light and dark
        theme support that automatically switches to match your device&apos;s
        system preferences. Interactive dialogs and tabs are built upon
        headless, accessible primitives from{' '}
        <a
          href="https://www.radix-ui.com/"
          target="_blank"
          rel="noopener noreferrer"
          className="text-sinbad-600 dark:text-sinbad-400 underline hover:text-sinbad-700 dark:hover:text-sinbad-300"
        >
          Radix UI
        </a>
        , ensuring smooth keyboard navigation and full accessibility compliance.
      </p>
      <p>
        <strong>Database &amp; Persistence:</strong> Links and metadata are
        stored in{' '}
        <a
          href="https://www.mongodb.com/"
          target="_blank"
          rel="noopener noreferrer"
          className="text-sinbad-600 dark:text-sinbad-400 underline hover:text-sinbad-700 dark:hover:text-sinbad-300"
        >
          MongoDB
        </a>
        , managed through{' '}
        <a
          href="https://typeorm.io/"
          target="_blank"
          rel="noopener noreferrer"
          className="text-sinbad-600 dark:text-sinbad-400 underline hover:text-sinbad-700 dark:hover:text-sinbad-300"
        >
          TypeORM
        </a>{' '}
        to define schema entities, automate collections, and maintain clean
        object-document mappings.
      </p>
      <p>
        <strong>In-Browser Machine Learning &amp; Vision:</strong> Link scanning
        from device cameras and images runs 100% locally in the browser—no
        images or video streams are ever transmitted to a server. For detailed
        information on the client-side Barcode Detection API, WebAssembly neural
        networks, and OCR engines, refer to the Link Scanning tab.
      </p>
      <p>
        <strong>Tooling &amp; Quality Assurance:</strong> Development workflow
        and code quality are powered by{' '}
        <a
          href="https://biomejs.dev/"
          target="_blank"
          rel="noopener noreferrer"
          className="text-sinbad-600 dark:text-sinbad-400 underline hover:text-sinbad-700 dark:hover:text-sinbad-300"
        >
          Biome
        </a>{' '}
        for high-speed linting and formatting. The test suite combines fast unit
        testing via{' '}
        <a
          href="https://vitest.dev/"
          target="_blank"
          rel="noopener noreferrer"
          className="text-sinbad-600 dark:text-sinbad-400 underline hover:text-sinbad-700 dark:hover:text-sinbad-300"
        >
          Vitest
        </a>{' '}
        with property-based testing from{' '}
        <a
          href="https://fast-check.dev/"
          target="_blank"
          rel="noopener noreferrer"
          className="text-sinbad-600 dark:text-sinbad-400 underline hover:text-sinbad-700 dark:hover:text-sinbad-300"
        >
          fast-check
        </a>
        . In addition, LSavr implements Progressive Web App (PWA) standards and
        the Web Share Target API for operating system-level link sharing.
      </p>
    </TabsContent>
  )
}

export default FaqTechnologies
