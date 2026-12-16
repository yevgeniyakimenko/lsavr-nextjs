import 'reflect-metadata'
import type { ObjectId } from 'mongodb'
import { Column, Entity, Index, ObjectIdColumn } from 'typeorm'

/**
 * Counts the requests one IP address made to one route in one time window.
 * MongoDB removes counters after their window ends (TTL index).
 */
@Entity('rate_limit')
export class RateLimit {
  @ObjectIdColumn()
  _id!: ObjectId

  /** Route, window start and hashed IP address; unique, so each has one counter */
  @Index({ unique: true })
  @Column()
  key!: string

  @Column()
  count!: number

  @Index({ expireAfterSeconds: 0 })
  @Column({ type: 'date' })
  expiresAt!: Date
}
