import { MAX_LINKS } from '../constants'

/**
 * What the new device does with its pairing token, after another device
 * approved (or has yet to approve) its code. The database sits behind
 * PairingClaimStore, so these steps can be tested without MongoDB.
 */

/** A link from the new device's list, and the ID its copy gets */
export interface CopyPlanEntry {
  sourceId: string
  linkId: string
}

export interface ClaimRecord {
  id: string
  requesterDeviceId: string | null
  approvedDeviceId: string | null
  /** When an accept started copying; cleared again if the copy fails */
  claimedAt: Date | null
  /** Set once the copy is complete: only then is the request linked */
  copiedCount: number | null
  /** Fixed by the first accept, so a retry copies the same links to the same IDs */
  copyPlan: CopyPlanEntry[] | null
}

export interface LinkToCopy {
  id: string
  link?: string
  description?: string
  isLink: boolean
  ipHash: string
  date: Date
}

export interface PairingClaimStore {
  /** The request with this token, unless it has expired */
  findLive(tokenHash: string, now: Date): Promise<ClaimRecord | null>
  /** The request, expired or not, until the database removes it */
  findById(id: string): Promise<ClaimRecord | null>
  /** Deletes the request unless it is linked or an accept holds its claim */
  deleteUnclaimed(tokenHash: string, now: Date): Promise<void>
  /**
   * Sets claimedAt to now if the request is live and not finished, and either
   * nobody holds the claim or its holder took it before staleBefore.
   * Only one caller can win.
   */
  tryClaim(id: string, now: Date, staleBefore: Date): Promise<boolean>
  /** Clears claimedAt, if it still is the given time */
  releaseClaim(id: string, claimedAt: Date): Promise<void>
  /**
   * Stores the plan unless one is stored already. Returns the stored plan,
   * or null if the request no longer exists.
   */
  saveCopyPlanOnce(
    id: string,
    plan: CopyPlanEntry[],
  ): Promise<CopyPlanEntry[] | null>
  /**
   * Sets copiedCount unless it is set already. Returns the stored count, or
   * null if the request no longer exists.
   */
  finish(id: string, copiedCount: number): Promise<number | null>

  countLinks(deviceId: string): Promise<number>
  newestLinkIds(deviceId: string, limit: number): Promise<string[]>
  findLinks(ids: string[]): Promise<LinkToCopy[]>
  /** A new, unused link ID */
  newLinkId(): string
  /** Inserts the links with their given IDs, skipping IDs that already exist */
  insertLinksSkippingExisting(
    links: (LinkToCopy & { deviceId: string })[],
  ): Promise<void>
  /** Which of these link IDs exist */
  existingLinkIds(ids: string[]): Promise<string[]>
}

export const CLAIM_ACTIONS = ['poll', 'accept', 'cancel'] as const
export type ClaimAction = (typeof CLAIM_ACTIONS)[number]

export type ClaimResult =
  | { status: 'cancelled' }
  | { status: 'pending' }
  | { status: 'approved'; linkCount: number }
  | { status: 'linked'; deviceId: string; copied: number }
  /** Expired, cancelled, or never existed */
  | { status: 'expired' }
  /** Another accept is still copying; retrying is safe */
  | { status: 'busy' }

/** A claim held this long without finishing is taken to be abandoned */
export const CLAIM_LEASE_MS = 30_000
/** How long an accept waits for a concurrent accept to finish */
export const WAIT_STEP_MS = 250
export const WAIT_STEPS = 12

export interface ClaimDeps {
  now?: () => Date
  sleep?: (ms: number) => Promise<void>
}

const defaultSleep = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms))

const linked = (deviceId: string, copied: number): ClaimResult => ({
  status: 'linked',
  deviceId,
  copied,
})

/**
 * - poll: pending until approved, then approved with the list's link count;
 *   the device ID is not revealed yet.
 * - accept: copies the new device's links into the list, then returns the
 *   device ID. Repeating it returns the same result.
 * - cancel: withdraws a request that is not linked and not being accepted.
 */
export async function claimPairing(
  store: PairingClaimStore,
  request: {
    tokenHash: string
    action: ClaimAction
    /** The device ID the caller sends now */
    callerDeviceId: string | null
  },
  { now = () => new Date(), sleep = defaultSleep }: ClaimDeps = {},
): Promise<ClaimResult> {
  const { tokenHash, action, callerDeviceId } = request

  if (action === 'cancel') {
    await store.deleteUnclaimed(tokenHash, now())
    return { status: 'cancelled' }
  }

  const record = await store.findLive(tokenHash, now())
  if (!record) return { status: 'expired' }
  const deviceId = record.approvedDeviceId
  if (!deviceId) return { status: 'pending' }
  if (record.copiedCount != null) return linked(deviceId, record.copiedCount)

  if (action === 'poll') {
    return { status: 'approved', linkCount: await store.countLinks(deviceId) }
  }

  const claimedAt = now()
  const won = await store.tryClaim(
    record.id,
    claimedAt,
    new Date(claimedAt.getTime() - CLAIM_LEASE_MS),
  )
  if (!won) return waitForFinish(store, record.id, deviceId, sleep)

  try {
    // A plan stored by an earlier attempt is kept, even one that failed
    // halfway, so its copies are not made twice
    const plan =
      record.copyPlan ??
      (await store.saveCopyPlanOnce(
        record.id,
        await planCopy(store, record, callerDeviceId, deviceId),
      ))
    if (!plan) return { status: 'expired' }

    const copied = await copyLinks(
      store,
      plan,
      record,
      callerDeviceId,
      deviceId,
    )
    // After a takeover two accepts may finish; the first count stands
    const stored = await store.finish(record.id, copied)
    return linked(deviceId, stored ?? copied)
  } catch (error) {
    // Let a retry take over at once, rather than after the lease
    await store.releaseClaim(record.id, claimedAt).catch(() => {})
    throw error
  }
}

/** Whether the caller still holds the ID it asked with */
const isRequester = (record: ClaimRecord, callerDeviceId: string | null) =>
  record.requesterDeviceId != null &&
  callerDeviceId === record.requesterDeviceId

/**
 * The new device's newest links, up to the list's free space. Copies rather
 * than moves: other devices may still use that list.
 */
async function planCopy(
  store: PairingClaimStore,
  record: ClaimRecord,
  callerDeviceId: string | null,
  targetDeviceId: string,
): Promise<CopyPlanEntry[]> {
  const sourceDeviceId = record.requesterDeviceId
  if (
    !sourceDeviceId ||
    !isRequester(record, callerDeviceId) ||
    sourceDeviceId === targetDeviceId
  ) {
    return []
  }

  const free = MAX_LINKS - (await store.countLinks(targetDeviceId))
  if (free <= 0) return []

  const sourceIds = await store.newestLinkIds(sourceDeviceId, free)
  return sourceIds.map((sourceId) => ({ sourceId, linkId: store.newLinkId() }))
}

/**
 * Makes the plan's copies that do not exist yet, and returns how many of
 * them exist, from this or earlier attempts. The plan may be minutes old, so
 * the caller and the list's free space are checked again: only the requester
 * copies, and never past MAX_LINKS.
 */
async function copyLinks(
  store: PairingClaimStore,
  plan: CopyPlanEntry[],
  record: ClaimRecord,
  callerDeviceId: string | null,
  targetDeviceId: string,
): Promise<number> {
  if (plan.length === 0) return 0
  const linkIds = plan.map((entry) => entry.linkId)

  if (isRequester(record, callerDeviceId)) {
    const existing = new Set(await store.existingLinkIds(linkIds))
    const free = MAX_LINKS - (await store.countLinks(targetDeviceId))
    // The plan is newest first, so the newest missing links go in
    const toCopy = plan
      .filter((entry) => !existing.has(entry.linkId))
      .slice(0, Math.max(0, free))

    if (toCopy.length > 0) {
      const sources = new Map(
        (await store.findLinks(toCopy.map((entry) => entry.sourceId))).map(
          (link) => [link.id, link],
        ),
      )
      // A link deleted from the new device since the plan was made is skipped
      const copies = toCopy.flatMap(({ sourceId, linkId }) => {
        const source = sources.get(sourceId)
        return source
          ? [{ ...source, id: linkId, deviceId: targetDeviceId }]
          : []
      })
      await store.insertLinksSkippingExisting(copies)
    }
  }

  return (await store.existingLinkIds(linkIds)).length
}

/**
 * Another accept holds the claim: report its result once it has one. Reads
 * the request by ID, so a copy that finishes just after the request expires
 * still counts as linked.
 */
async function waitForFinish(
  store: PairingClaimStore,
  id: string,
  deviceId: string,
  sleep: (ms: number) => Promise<void>,
): Promise<ClaimResult> {
  for (let step = 0; step < WAIT_STEPS; step++) {
    await sleep(WAIT_STEP_MS)
    const record = await store.findById(id)
    if (!record) return { status: 'expired' }
    if (record.copiedCount != null) return linked(deviceId, record.copiedCount)
    // The other accept failed and let go; this caller can retry
    if (!record.claimedAt) break
  }
  return { status: 'busy' }
}
