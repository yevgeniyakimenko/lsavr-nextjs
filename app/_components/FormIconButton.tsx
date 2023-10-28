import classNames from "classnames"

import FormIconButtonType from "@/_types/FormIconButtonType"

import { close } from "@/_share/SVG"

export default function FormIconButton({
  icon,
  classes = "",
  isLoading = false,
  onClick,
}: {
  icon: FormIconButtonType
  classes?: string
  isLoading?: boolean
  onClick: () => void
}) {
  return (
    <button
      className={classNames(
        "opacity-60 flex items-center justify-center  rounded min-w-[34px] p-2 cursor-pointer",
        "shadow-sm shadow-shark-600 dark:shadow-none",
        "bg-white dark:bg-shark-900 dark:border dark:border-shark-900",
        classes,
        isLoading
          ? " cursor-default"
          : " hover:opacity-100 active:bg-shark-50 dark:hover:bg-shark-800 dark:active:bg-shark-400 "
      )}
      onClick={onClick}
      title={icon}
    >
      {icon === "close" && close}
    </button>
  )
}
