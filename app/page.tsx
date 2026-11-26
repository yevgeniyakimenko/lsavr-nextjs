'use client'

import { Fragment, useCallback, useEffect, useRef, useState } from 'react'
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
import ModalLinkDevice, {
  LINK_DEVICE_TITLE_ID,
  type LinkDeviceView,
} from '@/_components/ModalLinkDevice'
import Navigation from '@/_components/Navigation'
import NetworkHintBanner from '@/_components/NetworkHintBanner'
import { useLinks } from '@/_hooks/useLinks'
import { usePresence } from '@/_hooks/usePresence'
import {
  type IncomingSharedData,
  useShareTarget,
} from '@/_hooks/useShareTarget'
import { readPairingCodeFromHash } from '@/_lib/utils/pairing'
import type Link from '@/_types/Link'

type ModalState =
  | { type: 'closed' }
  | { type: 'add'; initialLink?: Partial<Link> }
  | { type: 'edit'; link: Link }
  | { type: 'delete'; link: Link }
  | { type: 'qr'; link: Link }
  | { type: 'faq' }
  | { type: 'apple' }
  | { type: 'pair'; view: LinkDeviceView; code?: string }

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
    case 'pair':
      return { 'aria-labelledby': LINK_DEVICE_TITLE_ID }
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
    networkHint,
    isInitialLoading,
    isActionLoading,
    saveLink,
    deleteLink,
    adoptDeviceId,
    dismissNetworkHint,
  } = useLinks()

  const [modalState, setModalState] = useState<ModalState>({ type: 'closed' })
  const modalTypeRef = useRef(modalState.type)
  modalTypeRef.current = modalState.type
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

  // A pairing link (/#pair=CODE) opened on a device with the list, for example
  // from the phone's camera app. Waits for the list, so the approval question
  // can say what will be shared, and so this browser has its device ID.
  // Also handled when only the fragment changes, as when the link is pasted
  // into a tab that already shows LSavr.
  useEffect(() => {
    if (isInitialLoading) return
    const handlePairingLink = () => {
      const code = readPairingCodeFromHash(window.location.hash)
      if (!code) return
      // Never replace another open modal, which may hold unsaved input
      const openType = modalTypeRef.current
      if (openType !== 'closed' && openType !== 'pair') return
      window.history.replaceState(
        {},
        '',
        window.location.pathname + window.location.search,
      )
      setModalState({ type: 'pair', view: 'approve', code })
    }
    handlePairingLink()
    window.addEventListener('hashchange', handlePairingLink)
    return () => window.removeEventListener('hashchange', handlePairingLink)
  }, [isInitialLoading])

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
        onLinkDeviceClick={() =>
          setModalState({ type: 'pair', view: 'choose' })
        }
      />

      <main className="grow flex flex-col items-center gap-y-8 w-full px-4">
        {networkHint && !isInitialLoading && (
          <NetworkHintBanner
            onLinkClick={() => setModalState({ type: 'pair', view: 'show' })}
            onDismiss={dismissNetworkHint}
          />
        )}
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

            {shownModal.type === 'pair' && (
              <ModalLinkDevice
                // A new pairing link while this is open starts it afresh
                key={shownModal.code ?? shownModal.view}
                canApprove={Boolean(deviceId)}
                initialView={shownModal.view}
                initialCode={shownModal.code}
                linkCount={links.length}
                onLinked={adoptDeviceId}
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
