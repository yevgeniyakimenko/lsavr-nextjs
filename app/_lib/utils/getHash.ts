import { createHash } from 'crypto'

export default function getHash(s: string): string {
  return createHash('sha512').update(s + process.env.PEPPER).digest('hex')
}
