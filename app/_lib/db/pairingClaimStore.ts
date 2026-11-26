import { ObjectId } from 'mongodb'
import type { DataSource } from 'typeorm'
import { isOnlyDuplicateKeys } from '@/_lib/db/mongoErrors'
import { Link } from '@/_lib/entities/Link'
import { Pairing } from '@/_lib/entities/Pairing'
import type {
  ClaimRecord,
  LinkToCopy,
  PairingClaimStore,
} from '@/_lib/utils/pairingClaim'

function toRecord(pairing: Pairing): ClaimRecord {
  return {
    id: pairing._id.toHexString(),
    requesterDeviceId: pairing.requesterDeviceId ?? null,
    approvedDeviceId: pairing.approvedDeviceId ?? null,
    claimedAt: pairing.claimedAt ?? null,
    copiedCount: pairing.copiedCount ?? null,
    copyPlan: pairing.copyPlan ?? null,
  }
}

const toObjectIds = (ids: string[]) => ids.map((id) => new ObjectId(id))

export function createPairingClaimStore(
  dataSource: DataSource,
): PairingClaimStore {
  const pairings = dataSource.getMongoRepository(Pairing)
  const links = dataSource.getMongoRepository(Link)

  return {
    async findLive(tokenHash, now) {
      const pairing = await pairings.findOne({
        where: { tokenHash, expiresAt: { $gt: now } },
      })
      return pairing ? toRecord(pairing) : null
    },

    async findById(id) {
      const pairing = await pairings.findOne({
        where: { _id: new ObjectId(id) },
      })
      return pairing ? toRecord(pairing) : null
    },

    async deleteUnclaimed(tokenHash, now) {
      await pairings.deleteOne({
        tokenHash,
        expiresAt: { $gt: now },
        claimedAt: null,
        copiedCount: null,
      })
    },

    async tryClaim(id, now, staleBefore) {
      const before = await pairings.findOneAndUpdate(
        {
          _id: new ObjectId(id),
          expiresAt: { $gt: now },
          copiedCount: null,
          $or: [{ claimedAt: null }, { claimedAt: { $lt: staleBefore } }],
        },
        { $set: { claimedAt: now } },
      )
      return before !== null
    },

    async releaseClaim(id, claimedAt) {
      await pairings.updateOne(
        { _id: new ObjectId(id), claimedAt },
        { $set: { claimedAt: null } },
      )
    },

    async saveCopyPlanOnce(id, plan) {
      const _id = new ObjectId(id)
      await pairings.updateOne(
        { _id, copyPlan: null },
        { $set: { copyPlan: plan } },
      )
      const pairing = await pairings.findOne({ where: { _id } })
      if (!pairing) return null
      return pairing.copyPlan ?? plan
    },

    async finish(id, copiedCount) {
      const _id = new ObjectId(id)
      await pairings.updateOne(
        { _id, copiedCount: null },
        { $set: { copiedCount } },
      )
      const pairing = await pairings.findOne({ where: { _id } })
      return pairing?.copiedCount ?? null
    },

    countLinks: (deviceId) => links.countBy({ deviceId }),

    async newestLinkIds(deviceId, limit) {
      const found = await links.find({
        where: { deviceId },
        order: { date: 'DESC' },
        take: limit,
      })
      return found.map((link) => link._id.toHexString())
    },

    async findLinks(ids) {
      const found = await links.find({
        where: { _id: { $in: toObjectIds(ids) } },
      })
      return found.map(
        (link): LinkToCopy => ({
          id: link._id.toHexString(),
          link: link.link,
          description: link.description,
          isLink: link.isLink,
          ipHash: link.ipHash,
          date: link.date,
        }),
      )
    },

    newLinkId: () => new ObjectId().toHexString(),

    async insertLinksSkippingExisting(copies) {
      if (copies.length === 0) return
      try {
        // Unordered, so the inserts after an existing _id still happen
        await links.insertMany(
          copies.map(({ id, ...fields }) => ({
            _id: new ObjectId(id),
            ...fields,
          })),
          { ordered: false },
        )
      } catch (error) {
        if (!isOnlyDuplicateKeys(error)) throw error
      }
    },

    async existingLinkIds(ids) {
      const found = await links.find({
        where: { _id: { $in: toObjectIds(ids) } },
        select: { _id: true },
      })
      return found.map((link) => link._id.toHexString())
    },
  }
}
