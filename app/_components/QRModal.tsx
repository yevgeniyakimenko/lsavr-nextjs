import { useEffect, useState } from "react"
import QRCode from "react-qr-code"
import FormIconButton from "@/_components/FormIconButton"
import classNames from "classnames"

export default function QRModal({
  text,
  onClose,
}: {
  text: string
  onClose: () => void
}) {
  const [prefersDark, setPrefersDark] = useState(false)
  useEffect(() => {
    setPrefersDark(window.matchMedia("(prefers-color-scheme: dark)").matches)
  }, [])

  return (
    <div
      className={classNames(
        "relative max-w-full lg:max-w-3xl rounded-lg p-8 flex gap-x-4",
        "bg-shark-50",
        "shadow-sm dark:shadow-none shadow-shark-400"
      )}
      onClick={(e) => {
        e.stopPropagation()
        onClose()
      }}
    >
      <QRCode
        value={text}
        size={
          window.innerWidth
            ? window.innerWidth < 364
              ? window.innerWidth - 64
              : 360
            : 248
        }
        fgColor="#232326"
        bgColor="#f7f7f8"
      />
    </div>
  )
}
