import { MongoServerError } from 'mongodb'
import { type NextRequest, NextResponse } from 'next/server'
import { X_DEVICE_ID } from '@/_lib/constants'
import { getDataSource } from '@/_lib/db/dataSource'
import { Pairing } from '@/_lib/entities/Pairing'
import { parseDeviceId } from '@/_lib/utils/deviceId'
import getHash from '@/_lib/utils/getHash'
import { PAIRING_TTL_MS } from '@/_lib/utils/pairing'
import {
  generatePairingCode,
  generatePairingToken,
} from '@/_lib/utils/pairingServer'

export const fetchCache = 'default-no-store'

const DUPLICATE_KEY = 11000

/**
 * Starts pairing on a new device: returns a code to show and a token to keep.
 * The new device then polls /api/pair/claim with the token.
 */
export async function POST(req: NextRequest) {
  try {
    const requesterDeviceId = parseDeviceId(req.headers.get(X_DEVICE_ID))
    const dataSource = await getDataSource()
    const pairingRepo = dataSource.getMongoRepository(Pairing)

    const token = generatePairingToken()
    const expiresAt = new Date(Date.now() + PAIRING_TTL_MS)

    // A code collision is unlikely; retry with a new code if one happens
    for (let attempt = 0; attempt < 3; attempt++) {
      const code = generatePairingCode()
      try {
        await pairingRepo.save(
          pairingRepo.create({
            codeHash: getHash(code),
            tokenHash: getHash(token),
            requesterDeviceId,
            approvedDeviceId: null,
            claimedAt: null,
            expiresAt,
          }),
        )
        // Relative, so the client's countdown does not depend on its clock
        return NextResponse.json({ code, token, expiresInMs: PAIRING_TTL_MS })
      } catch (error) {
        if (
          !(error instanceof MongoServerError) ||
          error.code !== DUPLICATE_KEY
        ) {
          throw error
        }
      }
    }

    throw new Error('Could not generate a unique pairing code')
  } catch (error) {
    console.error('Error in POST /api/pair:', error)
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 },
    )
  }
}
