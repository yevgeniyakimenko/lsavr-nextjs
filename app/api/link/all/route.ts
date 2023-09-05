import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'

export const fetchCache = 'default-no-store'

export async function GET(req: NextRequest) {
  console.log('req:', req)

  const requestIp = require('request-ip')

  console.log('ip:', requestIp.getClientIp(req))

  console.log('req.headers.get("x-real-ip"):', req.headers.get('x-real-ip'))

  // const links = await prisma.link.findMany()
  
  // return NextResponse.json(links)
  return NextResponse.json({ message: 'hello' })
}

export async function DELETE(request: Request) {
  
}
