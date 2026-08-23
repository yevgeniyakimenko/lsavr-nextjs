'use client'

import axios from 'axios'
import { useEffect, useState } from 'react'
import DeleteDialog from '@/_components/LinkDeleteDialog'
import LinkForm from '@/_components/LinkForm'
import LinkList from '@/_components/LinkList'
import Loading from '@/_components/Loading'
import ModalBackground from '@/_components/ModalBackground'
import ModalGeneratedQR from '@/_components/ModalGeneratedQR'
import Navigation from '@/_components/Navigation'
import { LSAVR_DEVICE_ID } from '@/_lib/constants'
import { cn } from '@/_lib/utils'
import { getApiConfig } from '@/_lib/utils/api'
import type Link from '@/_types/Link'

const INITIAL_LINK_STATE: Link = {
  id: '',
  link: '',
  description: '',
  isLink: false,
}

export default function Home() {
  const [links, setLinks] = useState<Link[]>([])
  const [link, setLink] = useState<Link>(INITIAL_LINK_STATE)
  const [isModalOpen, setIsModalOpen] = useState<
    'add' | 'edit' | 'delete' | 'qr' | ''
  >('')
  const [isInitialLoading, setIsInitialLoading] = useState(true)
  const [isActionLoading, setIsActionLoading] = useState(false)

  useEffect(() => {
    ;(async () => {
      try {
        const response = await axios.get('/api/link/all', getApiConfig())
        const { links: fetchedLinks, deviceId: assignedDeviceId } =
          response.data
        setLinks(fetchedLinks)
        if (assignedDeviceId) {
          localStorage.setItem(LSAVR_DEVICE_ID, assignedDeviceId)
        }
      } catch (error) {
        console.error('Failed to fetch links:', error)
        alert('Failed to fetch links. Please refresh the page.')
      } finally {
        setIsInitialLoading(false)
      }
    })()
  }, [])

  return (
    <main
      className={cn(
        'relative flex flex-col items-center gap-y-8 min-h-dvh',
        'text-shark-900 dark:text-shark-100 dark:bg-shark-950',
      )}
    >
      <div
        className={cn(
          'relative w-full h-screen pb-10 min-h-screen overflow-y-auto',
          'flex flex-col items-center gap-y-8',
        )}
      >
        <Navigation
          links={links}
          onAddLinkClick={() => {
            setLink(INITIAL_LINK_STATE)
            setIsModalOpen('add')
          }}
        />

        {isInitialLoading ? (
          <Loading />
        ) : (
          <div className="flex flex-col items-center gap-y-8 w-full px-4">
            <LinkList
              links={links}
              onEditClick={handleEditClick}
              onDeleteClick={handleDeleteClick}
              onShowQRClick={handleShowQR}
            />
          </div>
        )}
      </div>

      {isModalOpen !== '' && (
        <ModalBackground onClick={handleCloseClick}>
          {(isModalOpen === 'add' || isModalOpen === 'edit') && (
            <LinkForm
              link={link.link}
              description={link.description}
              isLoading={isActionLoading}
              onLinkChange={(value) => setLink({ ...link, link: value })}
              onDescriptionChange={(value) =>
                setLink({ ...link, description: value })
              }
              onCloseClick={handleCloseClick}
              onSaveClick={() => handleSaveClick(link)}
            />
          )}

          {isModalOpen === 'delete' && (
            <DeleteDialog
              item={link}
              isLoading={isActionLoading}
              onConfirm={() => handleDeleteConfirm(link)}
              onCancel={handleCloseClick}
            />
          )}

          {isModalOpen === 'qr' && (
            <ModalGeneratedQR text={link.link} onClose={handleCloseClick} />
          )}
        </ModalBackground>
      )}
    </main>
  )

  function handleEditClick(link: Link) {
    setLink(link)
    setIsModalOpen('edit')
  }

  function handleCloseClick() {
    if (isActionLoading) return
    setIsModalOpen('')
    setLink(INITIAL_LINK_STATE)
  }

  async function handleSaveClick(linkToSave: Link) {
    if (isActionLoading) return
    setIsActionLoading(true)
    const config = getApiConfig()

    const payload = {
      ...linkToSave,
      link: linkToSave.link?.trim() ?? '',
      description: linkToSave.description?.trim() ?? '',
    }

    try {
      if (payload.id) {
        const response = await axios.put('/api/link', payload, config)
        const updatedLink = response.data
        const newLinks = links.map((item) => {
          if (item.id === payload.id) {
            return updatedLink
          }
          return item
        })
        setLinks(newLinks)
      } else {
        const response = await axios.post('/api/link', payload, config)
        setLinks([response.data, ...links])
      }
      setLink(INITIAL_LINK_STATE)
      setIsModalOpen('')
    } catch (error) {
      console.error('Failed to save link:', error)
      let errorMessage = 'Failed to save link. Please try again.'
      if (axios.isAxiosError(error) && error.response?.data?.error) {
        errorMessage = error.response.data.error
      } else if (error instanceof Error && error.message) {
        errorMessage = error.message
      }
      alert(errorMessage)
    } finally {
      setIsActionLoading(false)
    }
  }

  function handleDeleteClick(link: Link) {
    setIsModalOpen('delete')
    setLink(link)
  }

  async function handleDeleteConfirm(link: Link) {
    if (isActionLoading) return
    setIsActionLoading(true)

    try {
      if (link.id) {
        await axios.delete('/api/link', {
          ...getApiConfig(),
          data: link,
        })
      }
      setLinks(links.filter((item) => item.id !== link.id))
      setLink(INITIAL_LINK_STATE)
      setIsModalOpen('')
    } catch (error) {
      console.error('Failed to delete link:', error)
      alert('Failed to delete link. Please try again.')
    } finally {
      setIsActionLoading(false)
    }
  }

  function handleShowQR(link: Link) {
    setLink(link)
    setIsModalOpen('qr')
  }
}
