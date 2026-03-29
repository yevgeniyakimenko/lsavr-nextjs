import { getDataSource } from '@/_lib/db/dataSource'
import { Link } from '@/_lib/entities/Link'
import { type NextRequest, NextResponse } from 'next/server'
import getHash from '@/_lib/utils/getHash'

export const fetchCache = 'default-no-store'

export async function GET(req: NextRequest) {
  const ip: string =
    process.env.NODE_ENV === 'development'
      ? '127.0.0.1'
      : (req.headers.get('x-real-ip') as string)
  const hash = getHash(ip)

  const dataSource = await getDataSource()
  const linkRepo = dataSource.getMongoRepository(Link)

  const links = await linkRepo.find({
    where: {
      ipHash: hash,
    },
    order: {
      date: 'DESC',
    },
  })

  const data = links.map((link) => {
    return {
      id: link._id.toString(),
      link: link.link,
      description: link.description,
      isLink: link.isLink,
    }
  })

  return NextResponse.json(data)
}
