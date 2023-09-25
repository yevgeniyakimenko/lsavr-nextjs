import { useState } from "react"

import IconButton from "./LinkIconButton"

export default function LinkListItem({
  item,
  onEdit,
  onDelete,
}: {
  item: {
    link: string
    description: string
    isLink: boolean
    favorite?: boolean
  }
  onEdit: () => void
  onDelete: () => void
}) {
  const [showCopySuccess, setShowCopySuccess] = useState<boolean>(false)

  return (
    <li className="linkListItem block rounded-lg overflow-hidden shadow-sm shadow-shark-400 dark:shadow-none">
      <div className="link flex flex-col gap-y-4 p-4 bg-sinbad-300 dark:bg-sinbad-800">
        <div className="flex items-center justify-between  min-h-16 ">
          <div>
            {/* <IconButton
              icon={item.favorite ? "favorite" : "unfavorite"}
              onClick={() => {}}
              classes=""
              title="Favorite this link"
            /> */}
          </div>

          {item.link && (
            <div className="mx-4 pt-0.5 hidden sm:block">
              {item.isLink ?
                <a href={item.link} target="_blank" rel="noreferrer" className="cursor-pointer underline break-all">
                  <p>{item.link}</p>
                </a>
                :
                <span>{item.link}</span>
              }
            </div>
          )}

          <div className="flex gap-x-4">
            <IconButton
              icon={showCopySuccess ? "success" : "copy"}
              onClick={() => handleCopy(item)}
              classes=""
              title="Copy this link"
            />
            <IconButton
              icon="edit"
              onClick={onEdit}
              classes=""
              title="Edit this link"
            />
            <IconButton
              icon="delete"
              onClick={onDelete}
              classes=""
              title="Delete this link"
            />
          </div>
        </div>

        {item.link && (
          <div className="flex items-center justify-center my-2 sm:hidden">
            {item.isLink ?
              <a href={item.link} target="_blank" rel="noreferrer" className="cursor-pointer underline break-all">
                <p>{item.link}</p>
              </a>
              :
              <span>{item.link}</span>
            }
          </div>
        )}
      </div>

      {item.description && (
        <div className="description p-4 min-h-14 bg-shark-50 dark:bg-shark-900">
          {item.description}
        </div>
      )}
    </li>
  )

  function handleCopy(item: { link: string }) {
    setShowCopySuccess(true)
    navigator.clipboard.writeText(item.link)
    setTimeout(() => {
      setShowCopySuccess(false)
    }, 2000)
  }
}