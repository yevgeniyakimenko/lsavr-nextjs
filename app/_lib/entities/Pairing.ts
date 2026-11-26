import 'reflect-metadata'
import type { ObjectId } from 'mongodb'
import { Column, Entity, Index, ObjectIdColumn } from 'typeorm'

/**
 * A request from a new device to join an existing list. The code is shown on
 * the new device and typed or scanned on an approving device; the token stays
 * on the new device and is the only way to collect the approved device ID.
 * Both are stored hashed. MongoDB removes expired requests (TTL index).
 */
@Entity('pairing')
export class Pairing {
  @ObjectIdColumn()
  _id!: ObjectId

  @Index({ unique: true })
  @Column()
  codeHash!: string

  @Index({ unique: true })
  @Column()
  tokenHash!: string

  /** The new device's own ID when it asked; its links are copied to the shared list */
  @Column({ nullable: true })
  requesterDeviceId?: string | null

  /** Set once approved: the device ID the new device will adopt */
  @Column({ nullable: true })
  approvedDeviceId?: string | null

  /** Set when the new device accepts; later accepts return the same result */
  @Column({ type: 'date', nullable: true })
  claimedAt?: Date | null

  /** How many of the new device's links were copied on accept */
  @Column({ nullable: true })
  copiedCount?: number | null

  @Index({ expireAfterSeconds: 0 })
  @Column({ type: 'date' })
  expiresAt!: Date
}
