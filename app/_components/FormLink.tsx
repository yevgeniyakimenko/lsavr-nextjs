import FormIconButton from "@/_components/FormIconButton"
import { loader } from "@/_share/SVG"
import classNames from "classnames"

export default function LinkForm({
  link,
  description,
  isLoading = false,
  onLinkChange,
  onDescriptionChange,
  onCloseClick,
  onSaveClick,
}: {
  link: string
  description: string
  isLoading: boolean
  onLinkChange: (link: string) => void
  onDescriptionChange: (description: string) => void
  onCloseClick: () => void
  onSaveClick: () => void
}) {
  return (
    <div
      className={classNames(
        "relative grow max-w-3xl rounded-lg px-4 lg:px-8 pt-8 pb-6",
        "bg-shark-50 dark:bg-shark-950",
        "shadow-sm dark:shadow-none shadow-shark-400"
      )}
      onClick={(e) => e.stopPropagation()}
    >
      <form className="flex flex-col gap-y-5">
        <div className="flex flex-col gap-y-2.5">
          <label htmlFor="link" className="block font-medium">
            Link
          </label>
          <input
            type="url"
            name="link"
            id="link"
            placeholder="Your link here"
            value={link}
            spellCheck={false}
            autoFocus
            className={classNames(
              "w-full px-3 py-2 rounded-md outline outline-0 font-light",
              "bg-shark-50 dark:bg-shark-950 dark:focus:bg-shark-900",
              "border border-shark-300 focus:border-shark-400",
              "dark:border-shark-800 dark:focus:border-shark-600"
            )}
            onChange={(e) => onLinkChange(e.target.value)}
          />
        </div>

        <div className="flex flex-col gap-y-2.5">
          <label htmlFor="description" className="block font-medium">
            Description
          </label>
          <textarea
            name="description"
            id="description"
            placeholder="Add your description for the link"
            value={description}
            className={classNames(
              "resize-none w-full h-24 px-3 py-2 rounded-md outline outline-0 font-light",
              "bg-shark-50 dark:bg-shark-950 dark:focus:bg-shark-900",
              "border border-shark-300 focus:border-shark-400",
              "dark:border-shark-800 dark:focus:border-shark-600"
            )}
            onChange={(e) => onDescriptionChange(e.target.value)}
          />
        </div>

        <div className="flex justify-center">
          <button
            type="submit"
            className={classNames(
              "flex items-center gap-x-2 px-6 py-2 text-white rounded-md",
              "bg-gradient-to-b",
              "from-sinbad-400 from-50% to-sinbad-500",
              "hover:from-sinbad-500 hover:to-sinbad-600",
              "dark:from-sinbad-800 dark:from-50% dark:to-sinbad-900",
              "hover:dark:from-sinbad-700 hover:dark:to-sinbad-800",
              isLoading
                ? "cursor-default"
                : "hover:bg-sinbad-500 active:bg-shark-700" +
                    " dark:hover:bg-sinbad-700 dark:active:bg-shark-600"
            )}
            onClick={(e) => {
              e.preventDefault()
              onSaveClick()
            }}
          >
            {isLoading && <div className="-ml-0.5">{loader}</div>}
            Save link
          </button>
        </div>
      </form>

      <div className="absolute top-4 right-4 flex gap-x-4">
        <FormIconButton
          icon="close"
          onClick={onCloseClick}
          isLoading={isLoading}
        />
      </div>
    </div>
  )
}
