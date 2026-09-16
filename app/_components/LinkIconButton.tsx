import { FaRegTrashCan } from 'react-icons/fa6'
import { FiCopy, FiEdit } from 'react-icons/fi'
import { HiQrCode } from 'react-icons/hi2'
import { TbCheck } from 'react-icons/tb'
import { cn } from '@/_lib/utils'

export default function LinkIconButton({
  icon,
  onClick,
  classes = '',
  disabled = false,
  title = '',
}: {
  icon: LinkIconButtonType
  onClick: () => void
  classes?: string
  disabled?: boolean
  title?: string
}) {
  return (
    <button
      type="button"
      className={cn(
        'iconButton flex items-center justify-center rounded-sm h-9.5 w-9.5 cursor-pointer group',
        'shadow-xs dark:shadow-none shadow-shark-500',
        'dark:border',
        icon === 'delete'
          ? 'bg-jaffa-50 hover:bg-jaffa-100 active:bg-jaffa-200 dark:bg-red-600/20 dark:hover:bg-red-600/40 dark:active:bg-red-800/60 dark:border-red-300/40 dark:hover:border-red-300/50'
          : 'bg-sinbad-100 hover:bg-sinbad-50 active:bg-sinbad-100 dark:bg-sinbad-700 dark:hover:bg-sinbad-600 dark:active:bg-sinbad-500 dark:border-sinbad-600 dark:hover:border-sinbad-500',
        classes,
      )}
      onClick={onClick}
      disabled={disabled}
      title={title}
    >
      {icon === 'copy' && (
        <FiCopy
          className="text-sky-700 dark:text-shakespeare-300 -rotate-90"
          size={18}
        />
      )}
      {icon === 'edit' && (
        <FiEdit className="text-sky-700 dark:text-shakespeare-300" size={18} />
      )}
      {icon === 'delete' && (
        <FaRegTrashCan
          className="text-jaffa-700 dark:text-red-300/90"
          size={18}
        />
      )}
      {icon === 'success' && (
        <TbCheck className="text-sky-700 dark:text-shakespeare-300" size={20} />
      )}
      {icon === 'qr' && (
        <HiQrCode
          className="text-sky-700 dark:text-shakespeare-300"
          size={20}
        />
      )}
    </button>
  )
}

type LinkIconButtonType = 'copy' | 'delete' | 'edit' | 'qr' | 'success'
