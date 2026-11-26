/**
 * Last-resort copy for non-secure contexts (plain HTTP on the local LAN),
 * where `navigator.clipboard` is unavailable. Must run synchronously inside
 * the click handler.
 */
function legacyCopy(text: string): boolean {
  const previousFocus = document.activeElement as HTMLElement | null
  const field = Object.assign(document.createElement('textarea'), {
    value: text,
  })
  field.setAttribute('readonly', '')
  field.style.cssText = 'position:fixed;inset-block-start:0;opacity:0'
  document.body.append(field)
  field.select()
  try {
    return document.execCommand('copy')
  } finally {
    field.remove()
    // Selecting the temporary field moves focus; restore it.
    previousFocus?.focus({ preventScroll: true })
  }
}

export async function copyText(text: string): Promise<boolean> {
  if (!navigator.clipboard?.writeText) return legacyCopy(text)
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return legacyCopy(text)
  }
}
