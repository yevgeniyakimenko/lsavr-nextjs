'use client'

import { useCallback, useState } from 'react'
import DeleteDialog, {
  DELETE_DIALOG_TITLE_ID,
} from '@/_components/LinkDeleteDialog'
import { LINK_FORM_TITLE_ID } from '@/_components/LinkForm'
import LinkFormModal from '@/_components/LinkFormModal'
import LinkList from '@/_components/LinkList'
import Loading from '@/_components/Loading'
import ModalBackground from '@/_components/ModalBackground'
import ModalFaq, { FAQ_TITLE_ID } from '@/_components/ModalFaq'
import ModalGeneratedQR from '@/_components/ModalGeneratedQR'
import Navigation from '@/_components/Navigation'
import { useLinks } from '@/_hooks/useLinks'
import {
  type IncomingSharedData,
  useShareTarget,
} from '@/_hooks/useShareTarget'
import { cn } from '@/_lib/utils'
import type Link from '@/_types/Link'

type ModalState =
  | { type: 'closed' }
  | { type: 'add'; initialLink?: Partial<Link> }
  | { type: 'edit'; link: Link }
  | { type: 'delete'; link: Link }
  | { type: 'qr'; link: Link }
  | { type: 'faq' }
  | { type: 'apple' }

// Each modal's heading names the shared <dialog>; the QR code has no heading
function getModalName(type: ModalState['type']) {
  switch (type) {
    case 'add':
    case 'edit':
      return { 'aria-labelledby': LINK_FORM_TITLE_ID }
    case 'delete':
      return { 'aria-labelledby': DELETE_DIALOG_TITLE_ID }
    case 'faq':
    case 'apple':
      return { 'aria-labelledby': FAQ_TITLE_ID }
    case 'qr':
      return { 'aria-label': 'Link QR code' }
    default:
      return {}
  }
}

export default function Home() {
  const {
    links,
    deviceId,
    isInitialLoading,
    isActionLoading,
    saveLink,
    deleteLink,
  } = useLinks()

  const [modalState, setModalState] = useState<ModalState>({ type: 'closed' })

  // Handle incoming shared links from Web Share Target or iOS Shortcut (?url=...)
  useShareTarget(
    useCallback((data: IncomingSharedData) => {
      setModalState({
        type: 'add',
        initialLink: {
          id: '',
          link: data.link,
          description: data.description,
        },
      })
    }, []),
  )

  const handleCloseModal = () => {
    if (isActionLoading) return
    setModalState({ type: 'closed' })
  }

  const handleSave = async (linkToSave: Link) => {
    const success = await saveLink(linkToSave)
    if (success) {
      setModalState({ type: 'closed' })
    }
  }

  const handleDelete = async (linkToDelete: Link) => {
    const success = await deleteLink(linkToDelete)
    if (success) {
      setModalState({ type: 'closed' })
    }
  }

  return (
    <div
      className={cn(
        'relative flex flex-col items-center gap-y-8 min-h-dvh',
        'text-shark-900 dark:text-shark-100 dark:bg-shark-950',
      )}
    >
      <div
        className={cn(
          'relative w-full h-screen h-dvh pb-10 overflow-y-auto',
          // Keep focused items from scrolling under the sticky header
          'scroll-pt-24',
          'flex flex-col items-center gap-y-8',
        )}
      >
        <Navigation
          links={links}
          isLoading={isInitialLoading}
          onAddLinkClick={() => setModalState({ type: 'add' })}
          onFaqClick={() => setModalState({ type: 'faq' })}
        />

        <main className="grow flex flex-col items-center gap-y-8 w-full px-4">
          {isInitialLoading ? (
            <Loading />
          ) : (
            <LinkList
              links={links}
              onEditClick={(link) => setModalState({ type: 'edit', link })}
              onDeleteClick={(link) => setModalState({ type: 'delete', link })}
              onShowQRClick={(link) => setModalState({ type: 'qr', link })}
            />
          )}
        </main>
      </div>

      {modalState.type !== 'closed' && (
        <ModalBackground
          {...getModalName(modalState.type)}
          canClose={!isActionLoading}
          onClose={handleCloseModal}
        >
          {modalState.type === 'add' && (
            <LinkFormModal
              key={`add-modal-${modalState.initialLink?.link ?? 'default'}`}
              initialLink={modalState.initialLink}
              isEdit={false}
              isLoading={isActionLoading}
              onSave={handleSave}
              onClose={handleCloseModal}
            />
          )}

          {modalState.type === 'edit' && (
            <LinkFormModal
              key={`edit-modal-${modalState.link.id}`}
              initialLink={modalState.link}
              isEdit={true}
              isLoading={isActionLoading}
              onSave={handleSave}
              onClose={handleCloseModal}
            />
          )}

          {modalState.type === 'delete' && (
            <DeleteDialog
              item={modalState.link}
              isLoading={isActionLoading}
              onConfirm={() => handleDelete(modalState.link)}
              onCancel={handleCloseModal}
            />
          )}

          {modalState.type === 'qr' && (
            <ModalGeneratedQR
              text={modalState.link.link}
              onClose={handleCloseModal}
            />
          )}

          {(modalState.type === 'faq' || modalState.type === 'apple') && (
            <ModalFaq
              deviceId={deviceId}
              links={links}
              onClose={handleCloseModal}
            />
          )}
        </ModalBackground>
      )}
    </div>
  )
}
