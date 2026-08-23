import { createHash } from 'node:crypto'

export default function getHash(s?: string | null): string {
  const pepper = process.env.PEPPER ?? ''
  return createHash('sha512')
    .update((s ?? '') + pepper)
    .digest('hex')
}
