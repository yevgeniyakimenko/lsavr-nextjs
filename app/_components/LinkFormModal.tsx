'use client'

import { useState } from 'react'
import LinkForm from '@/_components/LinkForm'
import isUrl from '@/_lib/utils/isUrl'
import type Link from '@/_types/Link'

export default function LinkFormModal({
  initialLink,
  isEdit,
  isLoading = false,
  onSave,
  onClose,
}: {
  initialLink?: Partial<Link>
  isEdit?: boolean
  isLoading?: boolean
  onSave: (link: Link) => void
  onClose: () => void
}) {
  const [draft, setDraft] = useState<Link>({
    ...initialLink,
    id: initialLink?.id || '',
    link: initialLink?.link || '',
    description: initialLink?.description || '',
    isLink: initialLink?.isLink ?? isUrl(initialLink?.link || ''),
  })

  return (
    <LinkForm
      link={draft.link}
      description={draft.description}
      isLoading={isLoading}
      isEdit={isEdit}
      onLinkChange={(value) =>
        setDraft((prev) => ({
          ...prev,
          link: value,
          isLink: isUrl(value),
        }))
      }
      onDescriptionChange={(value) =>
        setDraft((prev) => ({ ...prev, description: value }))
      }
      onCloseClick={onClose}
      onSaveClick={() => onSave(draft)}
    />
  )
}
