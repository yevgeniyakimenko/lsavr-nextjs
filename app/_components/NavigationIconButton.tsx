import NavigationButtonType from "@/_types/NavigationButtonType"

import {
  gitHub,
  add,
  info,
  saveAll,
  successAll,
} from "@/_share/SVG"

export default function NavigationIconButton({
  icon,
  onClick,
  classes = "",
  disabled = false,
  title = "",
}: {
  icon: NavigationButtonType;
  onClick: () => void;
  classes?: string;
  disabled?: boolean;
  title?: string;
}) {
  return (
    <button
    className={`flex items-center justify-center shadow-sm shadow-shark-400 dark:shadow-none rounded min-w-[34px] p-2 bg-white hover:bg-shark-50 active:bg-shark-100 dark:bg-shark-600 dark:hover:bg-shark-500 dark:active:bg-shark-400 ${classes}`}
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
