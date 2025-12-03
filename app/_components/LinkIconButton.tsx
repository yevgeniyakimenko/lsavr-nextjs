import classNames from 'classnames'

import { HiQrCode } from 'react-icons/hi2'
import { FiCopy } from 'react-icons/fi'
import { TbCheck } from 'react-icons/tb'
import { FiEdit } from 'react-icons/fi'
import { FaTrashAlt } from 'react-icons/fa'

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
      className={classNames(
        'iconButton flex items-center justify-center rounded-sm h-[38px] w-[38px] cursor-pointer',
        'bg-sinbad-100 hover:bg-sinbad-50 active:bg-sinbad-100',
        'dark:bg-sinbad-700 dark:hover:bg-sinbad-600 dark:active:bg-sinbad-500',
        'shadow-xs dark:shadow-none shadow-shark-500',
        'dark:border dark:border-sinbad-600 dark:hover:border-sinbad-500',
        classes
      )}
      onClick={onClick}
      disabled={disabled}
      title={title}
    >
      {icon === 'copy' && (
        <FiCopy
          className='text-sky-700 dark:text-shakespeare-300 -rotate-90'
          size={18}
        />
      )}
      {icon === 'edit' && (
        <FiEdit className='text-sky-700 dark:text-shakespeare-300' size={18} />
      )}
      {icon === 'delete' && (
        <FaTrashAlt className='text-jaffa-700 dark:text-jaffa-500' size={18} />
      )}
      {icon === 'success' && (
        <TbCheck className='text-sky-700 dark:text-shakespeare-300' size={20} />
      )}
      {icon === 'qr' && (
        <HiQrCode
          className='text-sky-700 dark:text-shakespeare-300'
          size={20}
        />
      )}
    </button>
  )
}

type LinkIconButtonType = 'copy' | 'delete' | 'edit' | 'qr' | 'success'
