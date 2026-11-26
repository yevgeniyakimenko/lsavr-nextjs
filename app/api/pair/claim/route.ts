import type { ObjectId } from 'mongodb'
import { type NextRequest, NextResponse } from 'next/server'
import type { MongoRepository } from 'typeorm'
import { MAX_LINKS, X_DEVICE_ID } from '@/_lib/constants'
import { getDataSource } from '@/_lib/db/dataSource'
import { Link } from '@/_lib/entities/Link'
import { Pairing } from '@/_lib/entities/Pairing'
import { parseDeviceId } from '@/_lib/utils/deviceId'
import getHash from '@/_lib/utils/getHash'

export const fetchCache = 'default-no-store'

const EXPIRED = { error: 'This code has expired.' }

type Action = 'poll' | 'accept' | 'cancel'

/**
 * Called by the new device with its token, which only it holds.
 *
 * - poll: { status: 'pending' } until approved, then { status: 'approved',
 *   linkCount } so the device can check it is joining the list it expects.
 *   The device ID is not revealed yet.
 * - accept: { status: 'linked', deviceId, copied }. Repeating it returns the
 *   same result, so a lost response can be retried.
 * - cancel: withdraws the request (closing the code, or "not my list").
 *
 * 404 means the request expired or was cancelled.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null)
    const token =
      body && typeof body.token === 'string' && body.token.length <= 128
        ? body.token
        : null
    const action: Action | null =
      body?.action === undefined || body?.action === 'poll'
        ? 'poll'
        : body?.action === 'accept' || body?.action === 'cancel'
          ? body.action
          : null
    if (!token || !action) {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
    }

    const dataSource = await getDataSource()
    const pairingRepo = dataSource.getMongoRepository(Pairing)
    const live = { tokenHash: getHash(token), expiresAt: { $gt: new Date() } }

    if (action === 'cancel') {
      // An accepted request is kept, so a retried accept still succeeds
      await pairingRepo.deleteOne({ ...live, claimedAt: null })
      return NextResponse.json({ status: 'cancelled' })
    }

    const pairing = await pairingRepo.findOne({ where: live })
    if (!pairing) {
      return NextResponse.json(EXPIRED, { status: 404 })
    }
    const approvedDeviceId = pairing.approvedDeviceId
    if (!approvedDeviceId) {
      return NextResponse.json({ status: 'pending' })
    }

    const linkRepo = dataSource.getMongoRepository(Link)

    if (pairing.claimedAt) {
      return linked(approvedDeviceId, pairing.copiedCount ?? 0)
    }

    if (action === 'poll') {
      const linkCount = await linkRepo.countBy({ deviceId: approvedDeviceId })
      return NextResponse.json({ status: 'approved', linkCount })
    }

    // Only one accept does the copying; a concurrent one reads its result
    const won = await pairingRepo.findOneAndUpdate(
      { _id: pairing._id, claimedAt: null, expiresAt: { $gt: new Date() } },
      { $set: { claimedAt: new Date() } },
    )
    if (!won) {
      const again = await pairingRepo.findOne({ where: { _id: pairing._id } })
      return again?.claimedAt
        ? linked(approvedDeviceId, again.copiedCount ?? 0)
        : NextResponse.json(EXPIRED, { status: 404 })
    }

    let copied = 0
    try {
      copied = await copyRequesterLinks(
        linkRepo,
        pairing.requesterDeviceId,
        parseDeviceId(req.headers.get(X_DEVICE_ID)),
        approvedDeviceId,
      )
    } catch (error) {
      // Let a retry copy again
      await pairingRepo.updateOne(
        { _id: pairing._id as ObjectId },
        { $set: { claimedAt: null } },
      )
      throw error
    }
    await pairingRepo.updateOne(
      { _id: pairing._id as ObjectId },
      { $set: { copiedCount: copied } },
    )

    return linked(approvedDeviceId, copied)
  } catch (error) {
    console.error('Error in POST /api/pair/claim:', error)
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 },
    )
  }
}

function linked(deviceId: string, copied: number) {
  return NextResponse.json({ status: 'linked', deviceId, copied })
}

/**
 * Copies, rather than moves, the new device's own links into the shared
 * list: other devices may still use the old list. Newest first, up to the
 * shared list's free space. Only when the caller still holds the ID it asked
 * with, so nobody can copy a list they do not have.
 */
async function copyRequesterLinks(
  linkRepo: MongoRepository<Link>,
  requesterDeviceId: string | null | undefined,
  callerDeviceId: string | null,
  targetDeviceId: string,
): Promise<number> {
  if (
    !requesterDeviceId ||
    callerDeviceId !== requesterDeviceId ||
    requesterDeviceId === targetDeviceId
  ) {
    return 0
  }

  const free =
    MAX_LINKS - (await linkRepo.countBy({ deviceId: targetDeviceId }))
  if (free <= 0) return 0

  const source = await linkRepo.find({
    where: { deviceId: requesterDeviceId },
    order: { date: 'DESC' },
    take: free,
  })
  if (source.length === 0) return 0

  await linkRepo.insertMany(
    source.map(({ link, description, isLink, ipHash, date }) => ({
      link,
      description,
      isLink,
      ipHash,
      date,
      deviceId: targetDeviceId,
    })),
  )
  return source.length
}
