import classNames from "classnames"

import NavigationButtonType from "@/_types/NavigationButtonType"

import { gitHub, add, info, saveAll, successAll } from "@/_share/SVG"

export default function NavigationIconButton({
  icon,
  onClick,
  classes = "",
  disabled = false,
  title = "",
}: {
  icon: NavigationButtonType
  onClick: () => void
  classes?: string
  disabled?: boolean
  title?: string
}) {
  return (
    <button
      className={classNames(
        "flex items-center justify-center rounded min-w-[34px] p-2",
        "opacity-70 hover:opacity-100",
        "bg-white active:bg-shark-50",
        "shadow-sm dark:shadow-none shadow-shark-500 hover:shadow-shark-700",
        "dark:bg-shark-500 dark:hover:bg-shark-500 dark:active:bg-shark-400",
        "dark:border dark:border-shark-400",
        classes
      )}
      onClick={onClick}
      disabled={disabled}
      title={title}
    >
      {icon === "github" && gitHub}
      {icon === "add" && add}
      {icon === "info" && info}
      {icon === "saveAll" && saveAll}
      {icon === "successAll" && successAll}
    </button>
  )
}
