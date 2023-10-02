'use client'

import { useState, useEffect } from 'react'

import axios from 'axios'

import Link from '@/_types/Link'

import Navigation from '@/_components/Navigation'
import LinkList from '@/_components/LinkList'
import ModalBackground from '@/_components/ModalBackground'
import LinkForm from '@/_components/FormLink'
import DeleteDialog from '@/_components/DeleteDialog'

export default function Home() {
  const [links, setLinks] = useState<Link[]>([])
  const [link, setLink] = useState<Link>({
    id: "",
    link: "",
    description: "",
    isLink: false,
  })
  const [isModalOpen, setIsModalOpen] = useState<"add" | "edit" | "delete" | "">("")

  useEffect(() => {
    // setLinks(getLinks())
    ;(async () => {
      const response = await axios.get('/api/link/all')
      // console.log(response.data)
      setLinks(response.data)
    })()
  }, [])

  return (
    <main className="relative flex flex-col items-center gap-y-8 min-h-screen text-shark-900 dark:text-shark-100 dark:bg-shark-950">
      <div className="w-full h-screen overflow-y-auto flex flex-col items-center gap-y-8 min-h-screen pb-10">
        <Navigation
          links={links}
          onAddLinkClick={() => setIsModalOpen("add")}
        />

        <div className="flex flex-col items-center gap-y-8 w-full px-4">
          <LinkList
            links={links}
            onEditClick={handleEditClick}
            onDeleteClick={handleDeleteClick}
          />
        </div>
      </div>

      {isModalOpen !== "" && (
        <ModalBackground
          onClick={() => setIsModalOpen("")}
        >
          {(isModalOpen === "add" || isModalOpen === "edit") && (
            <LinkForm
              link={link.link}
              description={link.description}
              onLinkChange={(value) => setLink({ ...link, link: value })}
              onDescriptionChange={(value) => setLink({ ...link, description: value })}
              onCloseClick={handleCloseClick}
              onSaveClick={() => handleSaveClick(link)}
            />
          )}

          {isModalOpen === "delete" && (
            <DeleteDialog
              item={link}
              onConfirm={() => handleDeleteConfirm(link)}
              onCancel={handleCloseClick}
            />
          )}
        </ModalBackground>
      )}
    </main>
  )

  function handleEditClick(link: Link) {
    setLink(link)
    setIsModalOpen("edit")
  }

  function handleCloseClick() {
    setIsModalOpen("")
    setLink({
      id: "",
      link: "",
      description: "",
      isLink: false,
    })
  }

  async function handleSaveClick(link: Link) {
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
    setIsModalOpen("")
    setLink({
      id: "",
      link: "",
      description: "",
      isLink: false,
    })
  }

  function handleDeleteClick(link: Link) {
    setIsModalOpen("delete")
    setLink(link)
  }

  function handleDeleteConfirm(link: Link) {
    if (link.id) {
      axios.delete("/api/link", { data: link })
    }
    setIsModalOpen("")
    setLink({
      id: "",
      link: "",
      description: "",
      isLink: false,
    })
    setLinks(links.filter((item) => item.id !== link.id))
  }

  function getLinks() {
    return [
      {
        link: "https://www.wikipedia.org",
        description: "Wikipedia",
        isLink: true,
        favorite: false,
      },
      {
        link: "https://archive.org",
        description: "Internet Archive",
        isLink: true,
      },
      {
        link: "https://commons.wikimedia.org/wiki/Main_Page",
        description: "Wikimedia Commons",
        isLink: true,
        favorite: false,
      },
      {
        link: "",
        description: "This is a description",
        isLink: false,
        favorite: false,
      },
      {
        link: "https://www.wikipedia.org",
        description: "",
        isLink: true,
        favorite: true,
      },
      {
        link: "hello world",
        description: "This is a description",
        isLink: false,
        favorite: false,
      },
      {
        link: "",
        description: "This is a description",
        isLink: false,
        favorite: false,
      },
      {
        link: "https://www.wikipedia.org",
        description: "Wikipedia",
        isLink: true,
        favorite: false,
      },
      {
        link: "https://archive.org",
        description: "Internet Archive",
        isLink: true,
      },
      {
        link: "https://commons.wikimedia.org/wiki/Main_Page",
        description: "Wikimedia Commons",
        isLink: true,
        favorite: false,
      },
      {
        link: "",
        description: "This is a description",
        isLink: false,
        favorite: false,
      },
      {
        link: "https://www.wikipedia.org",
        description: "",
        isLink: true,
        favorite: true,
      },
      {
        link: "hello world",
        description: "This is a description",
        isLink: false,
        favorite: false,
      },
      {
        link: "",
        description: "This is a description",
        isLink: false,
        favorite: false,
      },
      {
        link: "https://www.wikipedia.org",
        description: "Wikipedia",
        isLink: true,
        favorite: false,
      },
      {
        link: "https://archive.org",
        description: "Internet Archive",
        isLink: true,
      },
      {
        link: "https://commons.wikimedia.org/wiki/Main_Page",
        description: "Wikimedia Commons",
        isLink: true,
        favorite: false,
      },
      {
        link: "",
        description: "This is a description",
        isLink: false,
        favorite: false,
      },
      {
        link: "https://www.wikipedia.org",
        description: "",
        isLink: true,
        favorite: true,
      },
      {
        link: "hello world",
        description: "This is a description",
        isLink: false,
        favorite: false,
      },
      {
        link: "",
        description: "This is a description",
        isLink: false,
        favorite: false,
      },
      {
        link: "https://www.wikipedia.org",
        description: "Wikipedia",
        isLink: true,
        favorite: false,
      },
      {
        link: "https://archive.org",
        description: "Internet Archive",
        isLink: true,
      },
      {
        link: "https://commons.wikimedia.org/wiki/Main_Page",
        description: "Wikimedia Commons",
        isLink: true,
        favorite: false,
      },
      {
        link: "",
        description: "This is a description",
        isLink: false,
        favorite: false,
      },
      {
        link: "https://www.wikipedia.org",
        description: "",
        isLink: true,
        favorite: true,
      },
      {
        link: "hello world",
        description: "This is a description",
        isLink: false,
        favorite: false,
      },
      {
        link: "",
        description: "This is a description",
        isLink: false,
        favorite: false,
      }
    ]
  }
}
