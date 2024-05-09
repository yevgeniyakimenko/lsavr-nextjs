"use client"

import Link from "next/link"
import classNames from "classnames"

import NavigationIconButton from "@/_components/NavigationIconButton"
import { gitHub, add, info, saveAll, successAll } from "@/_share/SVG"

export default function Navigation({
  links,
  onAddLinkClick,
}: {
  links: Link[]
  onAddLinkClick: () => void
}) {
  return (
    <nav
      className={classNames(
        "sticky top-0 z-10 grid grid-cols-3 w-full px-4 py-4",
        "lg:w-[1000px] lg:rounded-b-lg lg:px-6 lg:pb-[22px] lg:pt-5",
        "shadow-md dark:shadow-none shadow-shark-400 dark:shadow-neutral-500",
        "dark:border-b dark:border-b-shark-900",
        "bg-gradient-to-b from-white from-50% to-shark-200",
        "dark:bg-gradient-to-b dark:from-shark-700 dark:from-50% dark:to-shark-800"
      )}
    >
      <div className="w-fit self-center place-self-start">
        <h1 className="font-semibold text-2xl">LSavr</h1>
      </div>

      <div className="place-self-center">
        <NavigationIconButton
          title="Add a new link"
          classes="p-3"
          onClick={onAddLinkClick}
        >
          {add}
        </NavigationIconButton>
      </div>

      <div className="self-center place-self-end flex items-center gap-x-4">
        <span className="text-xs text-neutral-500">{links.length}/50</span>
        <NavigationIconButton
          title="Save all links as a tab-separated CSV table"
          onClick={handleCopy}
        >
          {saveAll}
        </NavigationIconButton>
        {/* <NavigationIconButton title="Site info">{info}</NavigationIconButton> */}

        {/* <Link href="https://github.com/yevgeniyakimenko/lsavr-nextjs">
          <NavigationIconButton title="Go to project GitHub page">
            {gitHub}
          </NavigationIconButton>
        </Link> */}
      </div>
    </nav>
  )

  function handleCopy() {
    let delimiter = "\t"
    let csvData = `Link${delimiter}Description\n`
    links.forEach((link) => {
      csvData += `"${link.link}"${delimiter}${link.description}\n`
    })

    const blob = new Blob([csvData], { type: "text/csv" })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.setAttribute("hidden", "")
    a.setAttribute("href", url)
    a.setAttribute("download", "Lsavr-links.csv")
    document.body.appendChild(a)
    a.click()
  }
}

interface Link {
  id: string
  link: string
  description: string
  isLink: boolean
}
