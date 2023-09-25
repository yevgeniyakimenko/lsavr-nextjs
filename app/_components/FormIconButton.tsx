import FormIconButtonType from "@/_types/FormIconButtonType"

import { close } from "@/_share/SVG"

export default function FormIconButton({
  icon,
  classes = "",
  onClick,
}: {
  icon: FormIconButtonType
  classes?: string
  onClick: () => void
}) {
  return (
    <button
      className={"opacity-60 hover:opacity-100 flex items-center justify-center shadow-sm shadow-shark-600 dark:shadow-none rounded min-w-[34px] p-2 bg-white active:bg-shark-50 dark:bg-shark-900 dark:hover:bg-shark-800 dark:active:bg-shark-400 dark:border dark:border-shark-900" + ` ${classes}`}
      onClick={onClick}
      title={icon}
    >
      {icon === "close" && close}
    </button>
  )
}
