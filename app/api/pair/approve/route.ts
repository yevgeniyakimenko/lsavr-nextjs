import Joi from 'joi'
import { NextResponse } from 'next/server'
import { X_DEVICE_ID } from '@/_lib/constants'
import { getDataSource } from '@/_lib/db/dataSource'
import { Pairing } from '@/_lib/entities/Pairing'
import { apiRoute } from '@/_lib/utils/apiRoute'
import { parseDeviceId } from '@/_lib/utils/deviceId'
import getHash from '@/_lib/utils/getHash'
import { normalizePairingCode, PAIRING_TTL_MS } from '@/_lib/utils/pairing'
import { parseBody } from '@/_lib/utils/routeHandler'

const NOT_FOUND = {
  error:
    'This code is wrong or has expired. Get a new code on the other device.',
}

/** Normalizes the code, so the validated value is the canonical code */
const bodySchema = Joi.object<{ code: string }>({
  code: Joi.string()
    .max(32)
    .required()
    .custom((value: string, helpers) => {
      return normalizePairingCode(value) ?? helpers.error('any.invalid')
    }),
})
  .unknown()
  .messages({ '*': 'Enter the 8-character code shown on the other device.' })

/**
 * Called by a device that already has the list: grants the device showing
 * the code access to the caller's device ID. Nothing is returned to the
 * approver; the new device collects the ID with its own token.
 */
export const POST = apiRoute('POST /api/pair/approve', async (req) => {
  const deviceId = parseDeviceId(req.headers.get(X_DEVICE_ID))
  if (!deviceId) {
    return NextResponse.json(
      {
        error: 'This browser has no list yet. Reload the page and try again.',
      },
      { status: 400 },
    )
  }

  const body = await parseBody(req, bodySchema)
  if (body.response) return body.response
  const { code } = body.value

  const dataSource = await getDataSource()
  const pairingRepo = dataSource.getMongoRepository(Pairing)
  const pending = {
    codeHash: getHash(code),
    approvedDeviceId: null,
    expiresAt: { $gt: new Date() },
  }

  const pairing = await pairingRepo.findOne({ where: pending })
  if (!pairing) {
    return NextResponse.json(NOT_FOUND, { status: 404 })
  }
  if (pairing.requesterDeviceId === deviceId) {
    return NextResponse.json(
      {
        error:
          'This code was created on this device. Approve it on the device that already has your links.',
      },
      { status: 409 },
    )
  }

  // The filter repeats the pending check, so only one approval can win.
  // The new device still has to accept, so give it a fresh expiry for that.
  const approved = await pairingRepo.findOneAndUpdate(
    { _id: pairing._id, ...pending },
    {
      $set: {
        approvedDeviceId: deviceId,
        expiresAt: new Date(Date.now() + PAIRING_TTL_MS),
      },
    },
  )
  if (!approved) {
    return NextResponse.json(NOT_FOUND, { status: 404 })
  }

  return NextResponse.json({ message: 'Device approved' })
})
