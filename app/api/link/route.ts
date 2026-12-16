import Joi from 'joi'
import { ObjectId } from 'mongodb'
import { NextResponse } from 'next/server'
import { MAX_LINKS, X_DEVICE_ID } from '@/_lib/constants'
import { getDataSource } from '@/_lib/db/dataSource'
import { Link } from '@/_lib/entities/Link'
import { apiRoute } from '@/_lib/utils/apiRoute'
import { parseDeviceId } from '@/_lib/utils/deviceId'
import { getClientIp } from '@/_lib/utils/getClientIp'
import getHash from '@/_lib/utils/getHash'
import isUrl from '@/_lib/utils/isUrl'
import { parseBody } from '@/_lib/utils/routeHandler'

const CONTENTS_ERROR = 'Please check the link and description contents'
const ID_ERROR = 'Invalid ID format'

// Clients send the whole link (isLink, date, ...), so unknown keys are allowed
// and ignored. isLink and date are always set by the server.
const contentFields = {
  link: Joi.string()
    .trim()
    .allow('')
    .max(2048)
    .default('')
    .messages({ '*': CONTENTS_ERROR }),
  description: Joi.string()
    .trim()
    .allow('')
    .max(512)
    .default('')
    .messages({ '*': CONTENTS_ERROR }),
}

const createSchema = Joi.object<{ link: string; description: string }>(
  contentFields,
)
  .unknown()
  .messages({ '*': 'Invalid request body' })

const updateSchema = Joi.object<{
  id: string
  link: string
  description: string
}>({
  // The same strings ObjectId accepts. DELETE checks in the handler instead,
  // since it answers an impossible ID as already deleted.
  id: Joi.string().hex().length(24).required().messages({ '*': ID_ERROR }),
  ...contentFields,
})
  .unknown()
  .messages({ '*': 'Invalid request body' })

const deleteSchema = Joi.object<{ id: string }>({
  id: Joi.string().required().messages({ '*': ID_ERROR }),
})
  .unknown()
  .messages({ '*': 'Invalid request body' })

export const POST = apiRoute('POST /api/link', async (req) => {
  const ipHash = getHash(getClientIp(req))

  const deviceId = parseDeviceId(req.headers.get(X_DEVICE_ID))
  if (!deviceId) {
    return NextResponse.json({ error: 'Invalid Device ID' }, { status: 400 })
  }

  const dataSource = await getDataSource()
  const linkRepo = dataSource.getMongoRepository(Link)

  const numOfLinks = await linkRepo.countBy({ deviceId })
  if (numOfLinks >= MAX_LINKS) {
    return NextResponse.json(
      { error: 'You have reached the maximum number of links.' },
      { status: 406 },
    )
  }

  const body = await parseBody(req, createSchema)
  if (body.response) return body.response
  const { link, description } = body.value

  const createdLink = await linkRepo.save(
    linkRepo.create({
      link,
      description,
      ipHash,
      deviceId,
      isLink: isUrl(link),
      date: new Date(),
    }),
  )

  return NextResponse.json({
    id: createdLink._id.toString(),
    link: createdLink.link,
    description: createdLink.description,
    isLink: createdLink.isLink,
    date: createdLink.date,
  })
})

export const PUT = apiRoute('PUT /api/link', async (req) => {
  const deviceId = parseDeviceId(req.headers.get(X_DEVICE_ID))
  if (!deviceId) {
    return NextResponse.json({ error: 'Invalid Device ID' }, { status: 400 })
  }

  const body = await parseBody(req, updateSchema)
  if (body.response) return body.response
  const { id, link, description } = body.value

  const dataSource = await getDataSource()
  const linkRepo = dataSource.getMongoRepository(Link)

  const existingLink = await linkRepo.findOneBy({
    _id: new ObjectId(id),
    deviceId,
  })
  if (!existingLink) {
    console.log('edit link error:', 'Original link not found:', id)
    return NextResponse.json({ error: 'Link not found' }, { status: 404 })
  }

  // Use save for updates to ensure proper handling of MongoDB entities
  Object.assign(existingLink, { link, description, isLink: isUrl(link) })
  const savedLink = await linkRepo.save(existingLink)

  return NextResponse.json({
    id: savedLink._id.toString(),
    link: savedLink.link,
    description: savedLink.description,
    isLink: savedLink.isLink,
    date: savedLink.date,
  })
})

export const DELETE = apiRoute('DELETE /api/link', async (req) => {
  const deviceId = parseDeviceId(req.headers.get(X_DEVICE_ID))
  if (!deviceId) {
    return NextResponse.json({ error: 'Invalid Device ID' }, { status: 400 })
  }

  const body = await parseBody(req, deleteSchema)
  if (body.response) return body.response
  const { id } = body.value

  // An ID that cannot exist is already deleted, as is one not found below
  if (!ObjectId.isValid(id)) {
    return NextResponse.json({ message: 'Link deleted' })
  }

  const dataSource = await getDataSource()
  const linkRepo = dataSource.getMongoRepository(Link)

  const existingLink = await linkRepo.findOneBy({
    _id: new ObjectId(id),
    deviceId,
  })
  if (!existingLink) {
    console.log('delete link error:', 'Original link not found:', id)
    return NextResponse.json({ message: 'Link deleted' })
  }

  await linkRepo.remove(existingLink)

  return NextResponse.json({ message: 'Link deleted' })
})
