'use client'

import LinkListItem from '@/_components/LinkListItem'
import type Link from '@/_types/Link'

export default function LinkList({
  links,
  onEditClick,
  onDeleteClick,
  onShowQRClick,
}: {
  links: Link[]
  onEditClick: (link: Link) => void
  onDeleteClick: (link: Link) => void
  onShowQRClick: (link: Link) => void
}) {
  return (
    <ul className="linkList flex flex-col gap-y-6 w-full lg:w-[1000px] sm:px-4">
      {links.map((link, index) => (
        <LinkListItem
          key={index}
          item={link}
          onEdit={() => onEditClick(link)}
          onDelete={() => onDeleteClick(link)}
          onShowQR={() => onShowQRClick(link)}
        />
      ))}
    </ul>
  )
}
