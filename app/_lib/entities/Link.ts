import 'reflect-metadata'
import type { ObjectId } from 'mongodb'
import { Column, Entity, Index, ObjectIdColumn } from 'typeorm'

@Entity('link')
export class Link {
  @ObjectIdColumn()
  _id!: ObjectId

  @Column({ type: 'date' })
  date: Date = new Date()

  @Column({ nullable: true })
  description?: string

  @Index()
  @Column()
  ipHash!: string

  @Index()
  @Column({ nullable: true })
  deviceId?: string

  @Column({ default: false })
  isLink!: boolean

  @Column({ nullable: true })
  link?: string
}
