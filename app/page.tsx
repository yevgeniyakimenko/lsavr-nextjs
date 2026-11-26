'use client'

import { Fragment, useCallback, useState } from 'react'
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
import { usePresence } from '@/_hooks/usePresence'
import {
  type IncomingSharedData,
  useShareTarget,
} from '@/_hooks/useShareTarget'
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
  // The closed modal stays rendered while it fades out
  const [shownModal, onModalExited, modalInstance] = usePresence(
    modalState.type === 'closed' ? null : modalState,
  )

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
    // The document scrolls rather than an inner container, so keyboard
    // scrolling, the collapsing mobile address bar and the modal's scroll
    // containment all apply to the page
    <div className="flex flex-col items-center gap-y-8 min-h-dvh pb-10">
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

      {shownModal && (
        <ModalBackground
          {...getModalName(shownModal.type)}
          open={modalState.type !== 'closed'}
          canClose={!isActionLoading}
          onClose={handleCloseModal}
          onExited={onModalExited}
        >
          {/* Remounts on reopen, so a modal reopened while fading out starts fresh */}
          <Fragment key={modalInstance}>
            {shownModal.type === 'add' && (
              <LinkFormModal
                key={`add-modal-${shownModal.initialLink?.link ?? 'default'}`}
                initialLink={shownModal.initialLink}
                isEdit={false}
                isLoading={isActionLoading}
                onSave={handleSave}
                onClose={handleCloseModal}
              />
            )}

            {shownModal.type === 'edit' && (
              <LinkFormModal
                key={`edit-modal-${shownModal.link.id}`}
                initialLink={shownModal.link}
                isEdit={true}
                isLoading={isActionLoading}
                onSave={handleSave}
                onClose={handleCloseModal}
              />
            )}

            {shownModal.type === 'delete' && (
              <DeleteDialog
                item={shownModal.link}
                isLoading={isActionLoading}
                onConfirm={() => handleDelete(shownModal.link)}
                onCancel={handleCloseModal}
              />
            )}

            {shownModal.type === 'qr' && (
              <ModalGeneratedQR
                text={shownModal.link.link}
                onClose={handleCloseModal}
              />
            )}

            {(shownModal.type === 'faq' || shownModal.type === 'apple') && (
              <ModalFaq
                deviceId={deviceId}
                links={links}
                onClose={handleCloseModal}
              />
            )}
          </Fragment>
        </ModalBackground>
      )}
    </div>
  )
}
