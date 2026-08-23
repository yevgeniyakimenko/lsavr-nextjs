export default function isUrl(s?: string | null): boolean {
  if (!s || typeof s !== 'string') return false
  const regexp =
    /^(ftp|http|https):\/\/(\w+:{0,1}\w*@)?(\S+)(:[0-9]+)?(\/|\/([\w#!:.?+=&%@!\-/]))?$/
  return regexp.test(s.trim())
}
