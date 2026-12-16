import Joi from 'joi'
import { NextResponse } from 'next/server'
import { X_DEVICE_ID } from '@/_lib/constants'
import { getDataSource } from '@/_lib/db/dataSource'
import { createPairingClaimStore } from '@/_lib/db/pairingClaimStore'
import { apiRoute } from '@/_lib/utils/apiRoute'
import { parseDeviceId } from '@/_lib/utils/deviceId'
import getHash from '@/_lib/utils/getHash'
import {
  CLAIM_ACTIONS,
  type ClaimAction,
  claimPairing,
} from '@/_lib/utils/pairingClaim'
import { parseBody } from '@/_lib/utils/routeHandler'

const bodySchema = Joi.object<{ token: string; action: ClaimAction }>({
  token: Joi.string().max(128).required(),
  action: Joi.string()
    .valid(...CLAIM_ACTIONS)
    .default('poll'),
})
  .unknown()
  .messages({ '*': 'Invalid request' })

/**
 * Called by the new device with its token, which only it holds. See
 * claimPairing for the actions. 404 means the request expired or was
 * cancelled; 503 means another accept is still running and a retry is safe.
 */
export const POST = apiRoute('POST /api/pair/claim', async (req) => {
  const body = await parseBody(req, bodySchema)
  if (body.response) return body.response
  const { token, action } = body.value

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
})
