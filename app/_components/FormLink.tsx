import FormIconButton from "@/_components/FormIconButton"
import { loader } from "@/_share/SVG"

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
      className="relative grow max-w-3xl rounded-lg px-4 lg:px-8 pt-8 pb-6 bg-white dark:bg-shark-950 shadow-sm shadow-shark-400 dark:shadow-none"
      onClick={(e) => e.stopPropagation()}
    >
      <form className="flex flex-col gap-y-5">
        <div className="flex flex-col gap-y-2.5">
          <label htmlFor="link" className="block font-medium">
            Link
          </label>
          <input
            type="text"
            name="link"
            id="link"
            placeholder="Your link here"
            value={link}
            autoFocus
            className="w-full px-3 py-2 rounded-md bg-white dark:bg-shark-950 dark:focus:bg-shark-900 border border-shark-200 focus:border-shark-400 dark:border-shark-800 dark:focus:border-shark-600 outline outline-0"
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
            className="resize-none w-full h-24 px-3 py-2 rounded-md bg-white dark:bg-shark-950 dark:focus:bg-shark-900 border border-shark-200 focus:border-shark-400 dark:border-shark-800 dark:focus:border-shark-600 outline outline-0"
            onChange={(e) => onDescriptionChange(e.target.value)}
          />
        </div>

        <div className="flex justify-center">
          <button
            type="submit"
            className={"flex items-center gap-x-2 px-6 py-2 text-white rounded-md bg-sinbad-400 dark:bg-sinbad-800" + (isLoading ? " cursor-default" : " hover:bg-sinbad-500 dark:hover:bg-sinbad-700 active:bg-shark-700 dark:active:bg-shark-600")}
            onClick={(e) => {
              e.preventDefault()
              onSaveClick()
            }}
          >
            {isLoading && (
              <div className="-ml-0.5">
                {loader}
              </div>
            )}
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
