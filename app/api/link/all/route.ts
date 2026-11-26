import { randomUUID } from 'node:crypto'
import { type NextRequest, NextResponse } from 'next/server'
import { X_DEVICE_ID } from '@/_lib/constants'
import { getDataSource } from '@/_lib/db/dataSource'
import { Link } from '@/_lib/entities/Link'
import { parseDeviceId } from '@/_lib/utils/deviceId'
import { getClientIp } from '@/_lib/utils/getClientIp'
import getHash from '@/_lib/utils/getHash'

export const fetchCache = 'default-no-store'

/** Links older than this no longer count as "LSavr is used on this network" */
const NETWORK_HINT_WINDOW_MS = 30 * 24 * 60 * 60 * 1000

export async function GET(req: NextRequest) {
  try {
    const dataSource = await getDataSource()
    const linkRepo = dataSource.getMongoRepository(Link)

    // Only a device ID grants access to links. A browser without one gets a
    // new, empty list; it joins another list only through pairing.
    let deviceId = parseDeviceId(req.headers.get(X_DEVICE_ID))
    let networkHint = false

    if (!deviceId) {
      deviceId = randomUUID()
      // Someone on this IP address already uses LSavr, so suggest pairing.
      // This reveals only that fact, never their links or ID.
      const ipHash = getHash(getClientIp(req))
      const recentLink = await linkRepo.findOne({
        where: {
          ipHash,
          date: { $gt: new Date(Date.now() - NETWORK_HINT_WINDOW_MS) },
        },
      })
      networkHint = recentLink !== null
    }

    const links = await linkRepo.find({
      where: { deviceId },
      order: { date: 'DESC' },
    })

    const data = links.map((link) => ({
      id: link._id.toString(),
      link: link.link,
      description: link.description,
      isLink: link.isLink,
      date: link.date,
    }))

    return NextResponse.json({ links: data, deviceId, networkHint })
  } catch (error) {
    console.error('Error in GET /api/link/all:', error)
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 },
    )
  }
}
