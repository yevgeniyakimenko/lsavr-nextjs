import classNames from "classnames"

import {
  gitHub,
  unfavorite,
  favorite,
  copy,
  edit,
  remove,
  success,
  qrCode,
  qrCodeHero,
  qrCodeLucile,
  qrCodeBox,
} from "@/_share/SVG"

export default function LinkIconButton({
  icon,
  onClick,
  classes = "",
  disabled = false,
  title = "",
}: {
  icon: LinkIconButtonType
  onClick: () => void
  classes?: string
  disabled?: boolean
  title?: string
}) {
  return (
    <button
      className={classNames(
        "iconButton flex items-center justify-center rounded min-w-[34px] p-2",
        "bg-sinbad-100 hover:bg-sinbad-50 active:bg-sinbad-100",
        "dark:bg-sinbad-700 dark:hover:bg-sinbad-600 dark:active:bg-sinbad-500",
        "shadow-sm dark:shadow-none shadow-shark-500",
        "dark:border dark:border-sinbad-600 hover:dark:border-sinbad-500",
        classes
      )}
      onClick={onClick}
      disabled={disabled}
      title={title}
    >
      {icon === "github" && gitHub}
      {icon === "unfavorite" && unfavorite}
      {icon === "favorite" && favorite}
      {icon === "copy" && copy}
      {icon === "edit" && edit}
      {icon === "delete" && remove}
      {icon === "success" && success}
      {icon === "qr" && qrCodeBox}
    </button>
  )
}

type LinkIconButtonType =
  | "unfavorite"
  | "favorite"
  | "copy"
  | "success"
  | "edit"
  | "delete"
  | "github"
  | "qr"
