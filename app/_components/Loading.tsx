import { ImLink } from 'react-icons/im'

export default function Loading() {
  return (
    <div className="w-full grow flex items-center justify-center pb-10">
      <ImLink
        className="text-shark-300 dark:text-shark-600 animate-pulse"
        size={64}
      />
    </div>
  )
}
