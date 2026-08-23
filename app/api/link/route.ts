import Joi from 'joi'
import { ObjectId } from 'mongodb'
import { type NextRequest, NextResponse } from 'next/server'
import { X_DEVICE_ID } from '@/_lib/constants'
import { getDataSource } from '@/_lib/db/dataSource'
import { Link } from '@/_lib/entities/Link'
import getHash from '@/_lib/utils/getHash'
import isUrl from '@/_lib/utils/isUrl'

const linkSchema = Joi.object({
  link: Joi.string().allow('').max(2048),
  description: Joi.string().allow('').max(512),
  ipHash: Joi.string().required(),
  deviceId: Joi.string().required(),
  isLink: Joi.boolean().required(),
  date: Joi.date(),
}).max(7)

const deviceIdSchema = Joi.string()
  .guid({ version: ['uuidv4'] })
  .required()

export const fetchCache = 'default-no-store'

export async function POST(req: NextRequest) {
  try {
    const ip: string =
      process.env.NODE_ENV === 'development'
        ? '127.0.0.1'
        : (req.headers.get('x-real-ip') as string)
    const ipHash = getHash(ip)
    const rawDeviceId = req.headers.get(X_DEVICE_ID)

    const { error: deviceIdError, value: deviceId } =
      deviceIdSchema.validate(rawDeviceId)
    if (deviceIdError) {
      return NextResponse.json({ error: 'Invalid Device ID' }, { status: 400 })
    }

    const dataSource = await getDataSource()
    const linkRepo = dataSource.getMongoRepository(Link)

    const numOfLinks = await linkRepo.countBy({
      deviceId: deviceId as string,
    })

    if (numOfLinks >= 50) {
      return NextResponse.json(
        { error: 'You have reached the maximum number of links.' },
        { status: 406 },
      )
    }

    const body = await req.json().catch(() => null)
    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { error: 'Invalid request body' },
        { status: 400 },
      )
    }

    const rawLink = typeof body.link === 'string' ? body.link.trim() : ''
    const rawDescription =
      typeof body.description === 'string' ? body.description.trim() : ''
    const isLink = isUrl(rawLink)
    const newLinkData = {
      link: rawLink,
      description: rawDescription,
      ipHash,
      deviceId: deviceId as string,
      isLink,
      date: new Date(),
    }

    const { error } = linkSchema.validate(newLinkData)
    if (error) {
      console.log('add link validation error:', error)
      return NextResponse.json(
        { error: 'Please check the link and description contents' },
        { status: 400 },
      )
    }

    const createdLink = await linkRepo.save(linkRepo.create(newLinkData))

    return NextResponse.json({
      id: createdLink._id.toString(),
      link: createdLink.link,
      description: createdLink.description,
      isLink: createdLink.isLink,
      date: createdLink.date,
    })
  } catch (error) {
    console.error('Error in POST /api/link:', error)
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 },
    )
  }
}

export async function PUT(req: NextRequest) {
  try {
    const rawDeviceId = req.headers.get(X_DEVICE_ID)
    const { error: deviceIdError, value: deviceId } =
      deviceIdSchema.validate(rawDeviceId)
    if (deviceIdError) {
      return NextResponse.json({ error: 'Invalid Device ID' }, { status: 400 })
    }

    const body = await req.json().catch(() => null)
    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { error: 'Invalid request body' },
        { status: 400 },
      )
    }

    const { id } = body
    if (!id || typeof id !== 'string') {
      return NextResponse.json({ error: 'Invalid ID format' }, { status: 400 })
    }

    const rawLink = typeof body.link === 'string' ? body.link.trim() : ''
    const rawDescription =
      typeof body.description === 'string' ? body.description.trim() : ''

    const dataSource = await getDataSource()
    const linkRepo = dataSource.getMongoRepository(Link)

    let objectId: ObjectId
    try {
      objectId = new ObjectId(id)
    } catch (_e) {
      return NextResponse.json({ error: 'Invalid ID format' }, { status: 400 })
    }

    const existingLink = await linkRepo.findOneBy({
      _id: objectId,
      deviceId: deviceId as string,
    })

    if (!existingLink) {
      console.log('edit link error:', 'Original link not found:', id)
      return NextResponse.json({ error: 'Link not found' }, { status: 404 })
    }

    const isLink = isUrl(rawLink)
    const updatedLinkData = {
      link: rawLink,
      description: rawDescription,
      isLink,
      ipHash: existingLink.ipHash,
      deviceId: deviceId as string,
    }

    const { error } = linkSchema.validate(updatedLinkData)
    if (error) {
      console.log('edit link validation error:', error)
      return NextResponse.json(
        { error: 'Please check the link and description contents' },
        { status: 400 },
      )
    }

    // Use save for updates to ensure proper handling of MongoDB entities
    Object.assign(existingLink, updatedLinkData)
    const savedLink = await linkRepo.save(existingLink)

    return NextResponse.json({
      id: savedLink._id.toString(),
      link: savedLink.link,
      description: savedLink.description,
      isLink: savedLink.isLink,
      date: savedLink.date,
    })
  } catch (error) {
    console.error('Error in PUT /api/link:', error)
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 },
    )
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const rawDeviceId = req.headers.get(X_DEVICE_ID)
    const { error: deviceIdError, value: deviceId } =
      deviceIdSchema.validate(rawDeviceId)
    if (deviceIdError) {
      return NextResponse.json({ error: 'Invalid Device ID' }, { status: 400 })
    }

    const body = await req.json().catch(() => null)
    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { error: 'Invalid request body' },
        { status: 400 },
      )
    }

    const { id } = body
    if (!id || typeof id !== 'string') {
      return NextResponse.json({ error: 'Invalid ID format' }, { status: 400 })
    }

    const dataSource = await getDataSource()
    const linkRepo = dataSource.getMongoRepository(Link)

    let objectId: ObjectId
    try {
      objectId = new ObjectId(id)
    } catch (_e) {
      return NextResponse.json({ message: 'Link deleted' })
    }

    const existingLink = await linkRepo.findOneBy({
      _id: objectId,
      deviceId: deviceId as string,
    })

    if (!existingLink) {
      console.log('delete link error:', 'Original link not found:', id)
      return NextResponse.json({ message: 'Link deleted' })
    }

    await linkRepo.remove(existingLink)

    return NextResponse.json({ message: 'Link deleted' })
  } catch (error) {
    console.error('Error in DELETE /api/link:', error)
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 },
    )
  }
}
