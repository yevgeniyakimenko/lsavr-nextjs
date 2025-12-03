import { PrismaClient } from '@prisma/client'
import Joi from 'joi'
import { type NextRequest, NextResponse } from 'next/server'
import getHash from '@/_lib/utils/getHash'
import isUrl from '@/_lib/utils/isUrl'

const prisma = new PrismaClient()
const saltRounds = 10
const linkSchema = Joi.object({
  link: Joi.string().allow('').max(160),
  description: Joi.string().allow('').max(512),
  ipHash: Joi.string().required(),
  isLink: Joi.boolean().required(),
}).max(6)

export const fetchCache = 'default-no-store'

export async function POST(req: NextRequest) {
  const ip: string =
    process.env.NODE_ENV === 'development'
      ? '127.0.0.1'
      : (req.headers.get('x-real-ip') as string)
  const ipHash = getHash(ip)

  const numOfLinks = await prisma.link.count({
    where: {
      ipHash,
    },
  })

  if (numOfLinks >= 50) {
    return NextResponse.json(
      { error: 'You have reached the maximum number of links.' },
      { status: 406 },
    )
  }

  const { link, description } = await req.json()
  const isLink = isUrl(link)
  const newLink = {
    link,
    description,
    ipHash,
    isLink,
  }

  const { error } = linkSchema.validate(newLink)
  if (error) {
    console.log('add link validation error:', error)
    return NextResponse.json(
      { error: 'Please check the link and description contents' },
      { status: 400 },
    )
  }

  const createdLink = await prisma.link.create({
    data: newLink,
  })

  return NextResponse.json({
    id: createdLink.id,
    link,
    description,
    isLink,
    date: createdLink.date,
  })
}

export async function PUT(req: NextRequest) {
  const ip: string =
    process.env.NODE_ENV === 'development'
      ? '127.0.0.1'
      : (req.headers.get('x-real-ip') as string)
  const ipHash = getHash(ip)

  const { id, link, description } = await req.json()

  const existingLink = await prisma.link.findUnique({
    where: {
      id,
      ipHash,
    },
  })

  if (!existingLink) {
    console.log('edit link error:', 'Original link not found:', id)
    return NextResponse.json({ error: 'Link not found' }, { status: 404 })
  }

  const isLink = isUrl(link)
  const updatedLink = {
    link,
    description,
    isLink,
    ipHash,
  }

  const { error } = linkSchema.validate(updatedLink)
  if (error) {
    console.log('edit link validation error:', error)
    return NextResponse.json(
      { error: 'Please check the link and description contents' },
      { status: 400 },
    )
  }

  const updated = await prisma.link.update({
    where: {
      id,
    },
    data: updatedLink,
  })

  return NextResponse.json(updatedLink)
}

export async function DELETE(req: NextRequest) {
  const ip: string =
    process.env.NODE_ENV === 'development'
      ? '127.0.0.1'
      : (req.headers.get('x-real-ip') as string)
  const ipHash = getHash(ip)

  const link = await req.json()
  // console.log('delete link:', link)
  const { id } = link

  // const { id } = await req.json()

  const existingLink = await prisma.link.findUnique({
    where: {
      id,
      ipHash,
    },
  })

  // console.log('existing link:', existingLink)

  if (!existingLink) {
    console.log('delete link error:', 'Original link not found:', id)
    return NextResponse.json({ message: 'Link deleted' })
  }

  const deleted = await prisma.link.delete({
    where: {
      id,
    },
  })

  // console.log('deleted:', deleted)

  return NextResponse.json({ message: 'Link deleted' })
}
