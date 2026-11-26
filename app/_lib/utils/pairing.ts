/**
 * Pairing codes link a new device to an existing list: the new device shows a
 * short code, and a device that already has the list approves it.
 *
 * Codes use Crockford's base32 alphabet (no I, L, O or U), so they are easy to
 * read aloud and type. When normalizing, O is read as 0 and I or L as 1.
 */
export const PAIRING_CODE_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
export const PAIRING_CODE_LENGTH = 8
export const PAIRING_TTL_MS = 5 * 60 * 1000
export const PAIRING_POLL_INTERVAL_MS = 2000

/** Fragment parameter of a pairing link; fragments never reach the server */
export const PAIRING_HASH_PARAM = 'pair'

const CODE_PATTERN = new RegExp(
  `^[${PAIRING_CODE_ALPHABET}]{${PAIRING_CODE_LENGTH}}$`,
)

/** Uppercases, drops spaces and hyphens, and reads O as 0 and I or L as 1 */
function canonicalize(input: string): string {
  return input
    .toUpperCase()
    .replace(/[\s-]/g, '')
    .replace(/O/g, '0')
    .replace(/[IL]/g, '1')
}

/** Returns the canonical code (8 uppercase symbols), or null if invalid */
export function normalizePairingCode(input: string): string | null {
  const code = canonicalize(input)
  return CODE_PATTERN.test(code) ? code : null
}

/** Splits a canonical code into two groups of four, e.g. ABCD-EFGH */
export function formatPairingCode(code: string): string {
  const half = PAIRING_CODE_LENGTH / 2
  return `${code.slice(0, half)}-${code.slice(half)}`
}

export function buildPairingUrl(origin: string, code: string): string {
  return `${origin}/#${PAIRING_HASH_PARAM}=${formatPairingCode(code)}`
}

/** Reads the code from a URL fragment such as "#pair=ABCD-EFGH" */
export function readPairingCodeFromHash(hash: string): string | null {
  const value = new URLSearchParams(hash.replace(/^#/, '')).get(
    PAIRING_HASH_PARAM,
  )
  return value ? normalizePairingCode(value) : null
}

/**
 * Accepts what a user types or scans: a bare code, or a pairing link.
 * Returns the canonical code, or null.
 */
export function parsePairingInput(input: string): string | null {
  const text = input.trim()
  if (!text) return null

  const hashIndex = text.indexOf('#')
  if (/^https?:\/\//i.test(text) || hashIndex !== -1) {
    return hashIndex === -1
      ? null
      : readPairingCodeFromHash(text.slice(hashIndex))
  }

  return normalizePairingCode(text)
}

/** Characters a pairing link shows; the rest must be read off the device */
export const PAIRING_CHECK_LENGTH = 4

/**
 * Whether the input matches the end of the code, with the same leniency as
 * normalizePairingCode. Used when a code arrives through a link, to make sure
 * the person is looking at the device that shows it.
 */
export function matchesCodeEnding(input: string, code: string): boolean {
  const typed = canonicalize(input)
  return typed.length === PAIRING_CHECK_LENGTH && code.endsWith(typed)
}
