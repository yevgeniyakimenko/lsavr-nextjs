'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import LinkListItem from '@/_components/LinkListItem'
import {
  mergePresence,
  type PresenceEntry,
  type PresencePhase,
} from '@/_lib/utils/listPresence'
import type Link from '@/_types/Link'

const getLinkId = (link: Link) => link.id

// Items shown on first render fade in one after another, capped so a long
// list does not keep the last ones waiting
const APPEAR_STAGGER_MS = 30
const APPEAR_STAGGER_MAX = 8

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
  const [entries, setEntries] = useState<PresenceEntry<Link>[]>(() =>
    links.map((item) => ({ item, phase: 'idle' })),
  )
  const [prevLinks, setPrevLinks] = useState(links)
  const [initialOrder] = useState(
    () => new Map(links.map((link, index) => [link.id, index])),
  )

  // Derive entries during render, so added and removed items start animating
  // in the same commit as the change
  if (links !== prevLinks) {
    setPrevLinks(links)
    setEntries(mergePresence(entries, links, getLinkId))
  }

  const handleFinished = useCallback((id: string, phase: PresencePhase) => {
    setEntries((prev) =>
      phase === 'exiting'
        ? prev.filter((e) => !(e.item.id === id && e.phase === 'exiting'))
        : prev.map((e) =>
            e.item.id === id && e.phase === 'entering'
              ? { ...e, phase: 'idle' }
              : e,
          ),
    )
  }, [])

  return (
    <ul className="linkList flex flex-col gap-y-6 w-full max-w-250 sm:px-4">
      {entries.map(({ item: link, phase }) => {
        const appearIndex = initialOrder.get(link.id)
        return (
          <PresenceListItem
            key={link.id}
            phase={phase}
            appearDelayMs={
              appearIndex === undefined
                ? 0
                : Math.min(appearIndex, APPEAR_STAGGER_MAX) * APPEAR_STAGGER_MS
            }
            onFinished={() => handleFinished(link.id, phase)}
          >
            <LinkListItem
              item={link}
              onEdit={() => onEditClick(link)}
              onDelete={() => onDeleteClick(link)}
              onShowQR={() => onShowQRClick(link)}
            />
          </PresenceListItem>
        )
      })}
    </ul>
  )
}

/**
 * List item that plays the `.link-list-item` transitions (see globals.css)
 * and reports when the transitions of its current phase have finished.
 */
function PresenceListItem({
  phase,
  appearDelayMs,
  onFinished,
  children,
}: {
  phase: PresencePhase
  appearDelayMs: number
  onFinished: () => void
  children: React.ReactNode
}) {
  const ref = useRef<HTMLLIElement>(null)
  const onFinishedRef = useRef(onFinished)
  onFinishedRef.current = onFinished

  useEffect(() => {
    const el = ref.current
    if (phase === 'idle' || !el) return

    // getAnimations() flushes styles, so the phase's transitions have started.
    // With none running (unsupported or no change) this settles at once.
    let isCurrent = true
    Promise.allSettled(el.getAnimations().map((a) => a.finished)).then(() => {
      if (isCurrent) onFinishedRef.current()
    })
    return () => {
      isCurrent = false
    }
  }, [phase])

  return (
    <li
      ref={ref}
      data-phase={phase}
      // A removed link is no longer actionable while it fades out
      inert={phase === 'exiting'}
      className="link-list-item"
      style={
        appearDelayMs
          ? ({ '--appear-delay': `${appearDelayMs}ms` } as React.CSSProperties)
          : undefined
      }
    >
      {children}
    </li>
  )
}
