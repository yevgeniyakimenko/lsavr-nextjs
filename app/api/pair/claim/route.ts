import { type NextRequest, NextResponse } from 'next/server'
import { X_DEVICE_ID } from '@/_lib/constants'
import { getDataSource } from '@/_lib/db/dataSource'
import { createPairingClaimStore } from '@/_lib/db/pairingClaimStore'
import { parseDeviceId } from '@/_lib/utils/deviceId'
import getHash from '@/_lib/utils/getHash'
import { type ClaimAction, claimPairing } from '@/_lib/utils/pairingClaim'

export const fetchCache = 'default-no-store'

/**
 * Called by the new device with its token, which only it holds. See
 * claimPairing for the actions. 404 means the request expired or was
 * cancelled; 503 means another accept is still running and a retry is safe.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null)
    const token =
      body && typeof body.token === 'string' && body.token.length <= 128
        ? body.token
        : null
    const action: ClaimAction | null =
      body?.action === undefined || body?.action === 'poll'
        ? 'poll'
        : body?.action === 'accept' || body?.action === 'cancel'
          ? body.action
          : null
    if (!token || !action) {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
    }

    const result = await claimPairing(
      createPairingClaimStore(await getDataSource()),
      {
        tokenHash: getHash(token),
        action,
        callerDeviceId: parseDeviceId(req.headers.get(X_DEVICE_ID)),
      },
    )

    switch (result.status) {
      case 'expired':
        return NextResponse.json(
          { error: 'This code has expired.' },
          { status: 404 },
        )
      case 'busy':
        return NextResponse.json(
          { error: 'Still linking this device. Try again in a moment.' },
          { status: 503, headers: { 'Retry-After': '2' } },
        )
      default:
        return NextResponse.json(result)
    }
  } catch (error) {
    console.error('Error in POST /api/pair/claim:', error)
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 },
    )
  }
}
