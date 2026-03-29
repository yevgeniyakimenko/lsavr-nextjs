'use client'

import axios from 'axios'
import classNames from 'classnames'
import { useEffect, useState } from 'react'

import DeleteDialog from '@/_components/LinkDeleteDialog'
import LinkForm from '@/_components/LinkForm'
import LinkList from '@/_components/LinkList'
import Loading from '@/_components/Loading'
import ModalBackground from '@/_components/ModalBackground'
import ModalGeneratedQR from '@/_components/ModalGeneratedQR'
import Navigation from '@/_components/Navigation'
import type Link from '@/_types/Link'
import { LSAVR_DEVICE_ID, X_DEVICE_ID } from './_lib/constants'


export default function Home() {
  const [links, setLinks] = useState<Link[]>([])
  const [link, setLink] = useState<Link>({
    id: '',
    link: '',
    description: '',
    isLink: false,
  })
  const [isModalOpen, setIsModalOpen] = useState<
    'add' | 'edit' | 'delete' | 'qr' | ''
  >('')
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    ;(async () => {
      setIsLoading(true)
      try {
        const cachedDeviceId = localStorage.getItem(LSAVR_DEVICE_ID)
        const response = await axios.get('/api/link/all', {
          headers: {
            [X_DEVICE_ID]: cachedDeviceId || '',
          },
        })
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
        setIsLoading(false)
      }
    })()
  }, [])

  return (
    <main
      className={classNames(
        'relative flex flex-col items-center gap-y-8 min-h-dvh',
        'text-shark-900 dark:text-shark-100 dark:bg-shark-950'
      )}
    >
      <div
        className={classNames(
          'relative w-full h-screen pb-10 min-h-screen overflow-y-auto',
          'flex flex-col items-center gap-y-8'
        )}
      >
        <Navigation
          links={links}
          onAddLinkClick={() => setIsModalOpen('add')}
        />

        {isLoading ? (
          <Loading />
        ) : (
          <div className='flex flex-col items-center gap-y-8 w-full px-4'>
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
        <ModalBackground onClick={() => setIsModalOpen('')}>
          {(isModalOpen === 'add' || isModalOpen === 'edit') && (
            <LinkForm
              link={link.link}
              description={link.description}
              isLoading={isLoading}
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
              isLoading={isLoading}
              onConfirm={() => handleDeleteConfirm(link)}
              onCancel={handleCloseClick}
            />
          )}

          {isModalOpen === 'qr' && (
            <ModalGeneratedQR text={link.link} onClose={handleHideQR} />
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
    if (isLoading) return
    setIsModalOpen('')
    setLink({
      id: '',
      link: '',
      description: '',
      isLink: false,
    })
  }

  async function handleSaveClick(link: Link) {
    if (isLoading) return
    setIsLoading(true)
    const deviceId = localStorage.getItem(LSAVR_DEVICE_ID)
    const config = {
      headers: {
        [X_DEVICE_ID]: deviceId || '',
      },
    }

    if (link.id) {
      const response = await axios.put('/api/link', link, config)
      const newLinks = links.map((item) => {
        if (item.id === link.id) {
          return response.data
        }
        return item
      })
      setLinks(newLinks)
    } else {
      const response = await axios.post('/api/link', link, config)
      setLinks([response.data, ...links])
    }
    setLink({
      id: '',
      link: '',
      description: '',
      isLink: false,
    })
    setIsModalOpen('')
    setIsLoading(false)
  }

  function handleDeleteClick(link: Link) {
    setIsModalOpen('delete')
    setLink(link)
  }

  function handleDeleteConfirm(link: Link) {
    if (isLoading) return
    setIsLoading(true)
    const deviceId = localStorage.getItem(LSAVR_DEVICE_ID)

    if (link.id) {
      axios.delete('/api/link', {
        headers: {
          [X_DEVICE_ID]: deviceId || '',
        },
        data: link,
      })
    }
    setLink({
      id: '',
      link: '',
      description: '',
      isLink: false,
    })
    setLinks(links.filter((item) => item.id !== link.id))
    setIsModalOpen('')
    setIsLoading(false)
  }

  function handleShowQR(link: Link) {
    setLink(link)
    setIsModalOpen('qr')
  }

  function handleHideQR() {
    setIsModalOpen('')
    setLink({
      id: '',
      link: '',
      description: '',
      isLink: false,
    })
  }
}
