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
    // setLinks(getLinks())
    ;(async () => {
      setIsLoading(true)
      const response = await axios.get('/api/link/all')
      // console.log(response.data)
      setLinks(response.data)
      setIsLoading(false)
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
    if (link.id) {
      const response = await axios.put('/api/link', link)
      const newLinks = links.map((item) => {
        if (item.id === link.id) {
          return response.data
        }
        return item
      })
      // console.log(response.data)
      setLinks(newLinks)
    } else {
      const response = await axios.post('/api/link', link)
      // console.log(response.data)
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
    if (link.id) {
      axios.delete('/api/link', { data: link })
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
