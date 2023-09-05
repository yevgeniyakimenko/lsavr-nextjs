import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'

export const fetchCache = 'default-no-store'

export async function GET(req: NextRequest) {
  console.log('req.headers.get("x-real-ip"):', req.headers.get('x-real-ip'))
  console.log('req.headers.get("x-forwarded-for"):', req.headers.get('x-forwarded-for'))

  // const links = await prisma.link.findMany()
  
  // return NextResponse.json(links)
  return NextResponse.json({ message: 'hello' })
}

export async function DELETE(request: Request) {
  
}
