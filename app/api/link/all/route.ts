import { PrismaClient } from '@prisma/client'
import { type NextRequest, NextResponse } from 'next/server'
import getHash from '@/_lib/utils/getHash'

const prisma = new PrismaClient()

export const fetchCache = 'default-no-store'

export async function GET(req: NextRequest) {
  const ip: string =
    process.env.NODE_ENV === 'development'
      ? '127.0.0.1'
      : (req.headers.get('x-real-ip') as string)
  const hash = getHash(ip)

  const links = await prisma.link.findMany({
    where: {
      ipHash: hash,
    },
    orderBy: {
      date: 'desc',
    },
  })

  const data = links.map((link) => {
    return {
      id: link.id,
      link: link.link,
      description: link.description,
      isLink: link.isLink,
    }
  })

  return NextResponse.json(data)
}

/* export async function DELETE(req: NextRequest) {
  const ip: string = process.env.NODE_ENV === 'development' ? '127.0.0.1' : req.headers.get('x-real-ip') as string
  const hash = getHash(ip)

  const deleted = await prisma.link.deleteMany({
    where: {
      ipHash: hash
    }
  })

  return NextResponse.json({ message: 'All links deleted'})
} */
