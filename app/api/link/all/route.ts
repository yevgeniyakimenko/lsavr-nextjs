import { randomUUID } from 'node:crypto'
import { type NextRequest, NextResponse } from 'next/server'
import { X_DEVICE_ID } from '@/_lib/constants'
import { getDataSource } from '@/_lib/db/dataSource'
import { Link } from '@/_lib/entities/Link'
import { getClientIp } from '@/_lib/utils/getClientIp'
import getHash from '@/_lib/utils/getHash'

export const fetchCache = 'default-no-store'

const UUID_V4_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export async function GET(req: NextRequest) {
  try {
    const ip = getClientIp(req)
    const hash = getHash(ip)
    const rawDeviceId = req.headers.get(X_DEVICE_ID)
    const userDeviceId =
      rawDeviceId && UUID_V4_REGEX.test(rawDeviceId) ? rawDeviceId : null

    const dataSource = await getDataSource()
    const linkRepo = dataSource.getMongoRepository(Link)

    let finalDeviceId = userDeviceId

    if (userDeviceId) {
      // Case 1: User already has a deviceId. Adopt any "unclaimed" links from this IP.
      await linkRepo.updateMany(
        {
          ipHash: hash,
          $or: [{ deviceId: { $exists: false } }, { deviceId: null }],
        },
        { $set: { deviceId: userDeviceId } },
      )
    } else {
      // Case 2: User has NO deviceId. Try to find one from existing links on this IP.
      const existingLinks = await linkRepo.find({
        where: { ipHash: hash },
      })

      const availableDeviceId = existingLinks.find((l) => l.deviceId)?.deviceId

      if (availableDeviceId) {
        finalDeviceId = availableDeviceId
        // Sync all other links from this IP to this deviceId
        await linkRepo.updateMany(
          {
            ipHash: hash,
            $or: [{ deviceId: { $exists: false } }, { deviceId: null }],
          },
          { $set: { deviceId: finalDeviceId } },
        )
      } else {
        // No links have a deviceId yet, or no links exist. Generate a new one.
        finalDeviceId = randomUUID()
        if (existingLinks.length > 0) {
          await linkRepo.updateMany(
            { ipHash: hash },
            { $set: { deviceId: finalDeviceId } },
          )
        }
      }
    }

    // Final fetch of all links belonging to this deviceId
    const links = await linkRepo.find({
      where: { deviceId: finalDeviceId },
      order: { date: 'DESC' },
    })

    const data = links.map((link) => ({
      id: link._id.toString(),
      link: link.link,
      description: link.description,
      isLink: link.isLink,
      date: link.date,
    }))

    return NextResponse.json({
      links: data,
      deviceId: finalDeviceId,
    })
  } catch (error) {
    console.error('Error in GET /api/link/all:', error)
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 },
    )
  }
}
