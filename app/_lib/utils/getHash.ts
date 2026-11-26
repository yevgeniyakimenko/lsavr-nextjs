import { createHash } from 'node:crypto'
import { getPepper } from './pepper'

export default function getHash(s?: string | null): string {
  return createHash('sha512')
    .update((s ?? '') + getPepper())
    .digest('hex')
}
