import type Link from '@/_types/Link'

function escapeTsvField(value: string | undefined): string {
  if (!value) return '""'
  let sanitized = value
  // Neutralize CSV/Spreadsheet formula injection (including leading whitespace/control chars)
  if (/^[\s\t\r\n]*[=+@\-|%]/.test(sanitized)) {
    sanitized = `'${sanitized}`
  }
  // Escape double quotes by doubling them
  return `"${sanitized.replaceAll('"', '""')}"`
}

export function exportLinksToTsv(links: Link[]): void {
  const delimiter = '\t'
  let csvData = `Link${delimiter}Description\n`
  links.forEach((link) => {
    csvData += `${escapeTsvField(link.link)}${delimiter}${escapeTsvField(link.description)}\n`
  })

  const blob = new Blob([csvData], {
    type: 'text/tab-separated-values;charset=utf-8;',
  })
  const url = window.URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.style.display = 'none'
  a.href = url
  a.download = 'Lsavr-links.tsv'
  document.body.appendChild(a)
  a.click()
  setTimeout(() => {
    if (document.body.contains(a)) {
      document.body.removeChild(a)
    }
    window.URL.revokeObjectURL(url)
  }, 100)
}
