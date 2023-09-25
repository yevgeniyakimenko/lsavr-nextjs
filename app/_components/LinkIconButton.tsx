import LinkIconButtonType from "@/_types/LinkIconButtonType"

import {
  gitHub,
  unfavorite,
  favorite,
  copy,
  edit,
  remove,
  success,
} from "@/_share/SVG"

export default function LinkIconButton({
  icon,
  onClick,
  classes = "",
  disabled = false,
  title = "",
}: {
  icon: LinkIconButtonType;
  onClick: () => void;
  classes?: string;
  disabled?: boolean;
  title?: string;
}) {
  return (
    <button
      className={`iconButton flex items-center justify-center shadow-sm shadow-shark-500 dark:shadow-none rounded min-w-[34px] p-2 bg-[#A1D8CD] hover:bg-sinbad-200 active:bg-sinbad-100 dark:bg-sinbad-700 dark:hover:bg-sinbad-600 dark:active:bg-sinbad-500 ${
        classes || ""
      }`}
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
    </button>
  );
}
