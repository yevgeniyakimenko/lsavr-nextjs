import { randomBytes, randomInt } from 'node:crypto'
import { PAIRING_CODE_ALPHABET, PAIRING_CODE_LENGTH } from './pairing'

/** 8 symbols of 32: about 10^12 codes, against a handful pending at a time */
export function generatePairingCode(): string {
  let code = ''
  for (let i = 0; i < PAIRING_CODE_LENGTH; i++) {
    code += PAIRING_CODE_ALPHABET[randomInt(PAIRING_CODE_ALPHABET.length)]
  }
  return code
}

/** Secret only the new device holds; it alone can collect the approval */
export function generatePairingToken(): string {
  return randomBytes(32).toString('base64url')
}
