import { beforeEach, describe, expect, it } from 'vitest'
import { MAX_LINKS } from '../constants'
import {
  CLAIM_LEASE_MS,
  type ClaimRecord,
  claimPairing,
  type LinkToCopy,
  type PairingClaimStore,
  WAIT_STEP_MS,
  WAIT_STEPS,
} from './pairingClaim'

const NEW_DEVICE = '11111111-1111-4111-8111-111111111111'
const LIST_DEVICE = '22222222-2222-4222-8222-222222222222'
const TOKEN = 'token-hash'
const T0 = new Date('2026-11-26T12:00:00Z')

type StoredLink = LinkToCopy & { deviceId: string }
type StoredPairing = ClaimRecord & { tokenHash: string; expiresAt: Date }

/** Behaves like the MongoDB store: link IDs are unique, as _id is */
class FakeStore implements PairingClaimStore {
  pairings = new Map<string, StoredPairing>()
  links = new Map<string, StoredLink>()
  private nextId = 0
  /** Insert calls fail after inserting this many links, once */
  failInsertAfter: number | null = null
  /** The next insert call waits on this before inserting */
  insertGate: Promise<void> | null = null
  insertCalls = 0

  addLinks(deviceId: string, count: number, prefix = deviceId.slice(0, 1)) {
    for (let i = 0; i < count; i++) {
      const id = `${prefix}-${i}`
      this.links.set(id, {
        id,
        deviceId,
        link: `https://example.com/${id}`,
        isLink: true,
        ipHash: 'ip',
        // Higher i is newer
        date: new Date(T0.getTime() - (count - i) * 1000),
      })
    }
  }

  addPairing(fields: Partial<StoredPairing> = {}): StoredPairing {
    const pairing: StoredPairing = {
      id: 'p1',
      tokenHash: TOKEN,
      expiresAt: new Date(T0.getTime() + 5 * 60_000),
      requesterDeviceId: NEW_DEVICE,
      approvedDeviceId: LIST_DEVICE,
      claimedAt: null,
      copiedCount: null,
      copyPlan: null,
      ...fields,
    }
    this.pairings.set(pairing.id, pairing)
    return pairing
  }

  linksOf(deviceId: string) {
    return [...this.links.values()].filter((l) => l.deviceId === deviceId)
  }

  async findLive(tokenHash: string, now: Date) {
    const p = [...this.pairings.values()].find(
      (p) => p.tokenHash === tokenHash && p.expiresAt > now,
    )
    return p ? { ...p } : null
  }

  async findById(id: string) {
    const p = this.pairings.get(id)
    return p ? { ...p } : null
  }

  async deleteUnclaimed(tokenHash: string, now: Date) {
    for (const p of this.pairings.values()) {
      if (
        p.tokenHash === tokenHash &&
        p.expiresAt > now &&
        !p.claimedAt &&
        p.copiedCount == null
      ) {
        this.pairings.delete(p.id)
      }
    }
  }

  async tryClaim(id: string, now: Date, staleBefore: Date) {
    const p = this.pairings.get(id)
    if (
      !p ||
      p.expiresAt <= now ||
      p.copiedCount != null ||
      (p.claimedAt && p.claimedAt >= staleBefore)
    ) {
      return false
    }
    p.claimedAt = now
    return true
  }

  async releaseClaim(id: string, claimedAt: Date) {
    const p = this.pairings.get(id)
    if (p?.claimedAt?.getTime() === claimedAt.getTime()) p.claimedAt = null
  }

  async saveCopyPlanOnce(id: string, plan: ClaimRecord['copyPlan'] & {}) {
    const p = this.pairings.get(id)
    if (!p) return null
    p.copyPlan ??= plan
    return p.copyPlan
  }

  async finish(id: string, copiedCount: number) {
    const p = this.pairings.get(id)
    if (!p) return null
    p.copiedCount ??= copiedCount
    return p.copiedCount
  }

  async countLinks(deviceId: string) {
    return this.linksOf(deviceId).length
  }

  async newestLinkIds(deviceId: string, limit: number) {
    return this.linksOf(deviceId)
      .sort((a, b) => b.date.getTime() - a.date.getTime())
      .slice(0, limit)
      .map((l) => l.id)
  }

  async findLinks(ids: string[]) {
    return ids.flatMap((id) => {
      const link = this.links.get(id)
      return link ? [{ ...link }] : []
    })
  }

  newLinkId() {
    return `copy-${this.nextId++}`
  }

  async insertLinksSkippingExisting(copies: StoredLink[]) {
    this.insertCalls++
    const gate = this.insertGate
    this.insertGate = null
    if (gate) await gate
    let inserted = 0
    for (const copy of copies) {
      if (this.failInsertAfter !== null && inserted >= this.failInsertAfter) {
        this.failInsertAfter = null
        throw new Error('connection lost')
      }
      if (!this.links.has(copy.id)) {
        this.links.set(copy.id, { ...copy })
        inserted++
      }
    }
  }

  async existingLinkIds(ids: string[]) {
    return ids.filter((id) => this.links.has(id))
  }
}

function must<T>(value: T | null | undefined): T {
  if (value == null) throw new Error('expected a value')
  return value
}

/** A promise the test settles, to hold an accept in the middle of its copy */
function gate() {
  let release!: () => void
  const promise = new Promise<void>((resolve) => {
    release = resolve
  })
  return { promise, release }
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 0))

let store: FakeStore
let clock: Date
/** Milliseconds each sleep asked for, without actually waiting */
let slept: number[]
/** Runs at each sleep, as if that time passed */
let onSleep: (() => void) | null

const claim = (
  action: 'poll' | 'accept' | 'cancel',
  callerDeviceId: string | null = NEW_DEVICE,
) =>
  claimPairing(
    store,
    { tokenHash: TOKEN, action, callerDeviceId },
    {
      now: () => clock,
      sleep: async (ms) => {
        slept.push(ms)
        onSleep?.()
        await tick()
      },
    },
  )

beforeEach(() => {
  store = new FakeStore()
  clock = T0
  slept = []
  onSleep = null
})

describe('poll and cancel', () => {
  it('reports pending until approved, then the list size', async () => {
    store.addLinks(LIST_DEVICE, 3)
    store.addPairing({ approvedDeviceId: null })
    expect(await claim('poll')).toEqual({ status: 'pending' })

    must(store.pairings.get('p1')).approvedDeviceId = LIST_DEVICE
    expect(await claim('poll')).toEqual({ status: 'approved', linkCount: 3 })
  })

  it('reports an expired or unknown request', async () => {
    store.addPairing({ expiresAt: T0 })
    expect(await claim('poll')).toEqual({ status: 'expired' })
    expect(await claim('accept')).toEqual({ status: 'expired' })
  })

  it('cancels a request no accept has started on', async () => {
    store.addPairing()
    expect(await claim('cancel')).toEqual({ status: 'cancelled' })
    expect(store.pairings.size).toBe(0)
  })

  it('keeps a request while an accept copies, and lets the accept finish', async () => {
    store.addLinks(NEW_DEVICE, 3)
    store.addPairing()
    const { promise, release } = gate()
    store.insertGate = promise

    const accept = claim('accept')
    await tick()
    await claim('cancel')
    expect(store.pairings.size).toBe(1)

    release()
    expect(await accept).toMatchObject({ status: 'linked', copied: 3 })
  })

  it('keeps a linked request, so a retried accept still succeeds', async () => {
    store.addPairing()
    await claim('accept')
    await claim('cancel')
    expect(await claim('accept')).toMatchObject({ status: 'linked' })
  })

  it('cancels a request after a failed accept', async () => {
    store.addLinks(NEW_DEVICE, 3)
    store.addPairing()
    store.failInsertAfter = 0
    await expect(claim('accept')).rejects.toThrow()

    await claim('cancel')
    expect(store.pairings.size).toBe(0)
    expect(await claim('accept')).toEqual({ status: 'expired' })
  })
})

describe('accept', () => {
  it('copies the newest links that fit and returns the device ID', async () => {
    store.addLinks(LIST_DEVICE, MAX_LINKS - 2)
    store.addLinks(NEW_DEVICE, 5)
    store.addPairing()

    expect(await claim('accept')).toEqual({
      status: 'linked',
      deviceId: LIST_DEVICE,
      copied: 2,
    })
    const copiedUrls = store
      .linksOf(LIST_DEVICE)
      .filter((l) => l.id.startsWith('copy-'))
      .map((l) => l.link)
    expect(copiedUrls.sort()).toEqual([
      'https://example.com/1-3',
      'https://example.com/1-4',
    ])
    // Copied, not moved
    expect(store.linksOf(NEW_DEVICE)).toHaveLength(5)
  })

  it('returns the same result when repeated, without copying again', async () => {
    store.addLinks(NEW_DEVICE, 3)
    store.addPairing()
    const first = await claim('accept')
    const second = await claim('accept')
    expect(second).toEqual(first)
    expect(store.insertCalls).toBe(1)
    expect(store.linksOf(LIST_DEVICE)).toHaveLength(3)
  })

  it('copies nothing when the caller no longer holds the requesting ID', async () => {
    store.addLinks(NEW_DEVICE, 3)
    store.addPairing()
    expect(await claim('accept', null)).toMatchObject({ copied: 0 })
    expect(store.linksOf(LIST_DEVICE)).toHaveLength(0)
  })

  it('reports expired when the request is removed before the plan is saved', async () => {
    store.addLinks(NEW_DEVICE, 3)
    store.addPairing()
    store.saveCopyPlanOnce = async () => null
    expect(await claim('accept')).toEqual({ status: 'expired' })
    expect(store.linksOf(LIST_DEVICE)).toHaveLength(0)
  })

  it('copies nothing when the new device already uses the list', async () => {
    store.addLinks(LIST_DEVICE, 3)
    store.addPairing({ requesterDeviceId: LIST_DEVICE })
    expect(await claim('accept', LIST_DEVICE)).toMatchObject({ copied: 0 })
    expect(store.linksOf(LIST_DEVICE)).toHaveLength(3)
  })
})

describe('concurrent accepts', () => {
  it('makes the second accept wait for the first to finish copying', async () => {
    store.addLinks(NEW_DEVICE, 3)
    store.addPairing()
    const { promise, release } = gate()
    store.insertGate = promise

    const first = claim('accept')
    let secondResult: unknown = null
    const second = claim('accept').then((result) => {
      secondResult = result
      return result
    })

    // Waits several steps while the first accept is held mid-copy
    for (let i = 0; i < 5; i++) await tick()
    expect(slept.length).toBeGreaterThanOrEqual(3)
    expect(secondResult).toBeNull()

    release()
    const expected = { status: 'linked', deviceId: LIST_DEVICE, copied: 3 }
    expect(await first).toEqual(expected)
    expect(await second).toEqual(expected)
    expect(store.insertCalls).toBe(1)
    expect(store.linksOf(LIST_DEVICE)).toHaveLength(3)
  })

  it('tells the second accept to retry when the first takes too long', async () => {
    store.addLinks(NEW_DEVICE, 3)
    store.addPairing()
    const { promise, release } = gate()
    store.insertGate = promise

    const first = claim('accept')
    expect(await claim('accept')).toEqual({ status: 'busy' })
    expect(slept).toEqual(Array(WAIT_STEPS).fill(WAIT_STEP_MS))

    release()
    await first
    expect(await claim('accept')).toMatchObject({ copied: 3 })
  })

  it('reports linked to a waiting accept when the request expires meanwhile', async () => {
    store.addLinks(NEW_DEVICE, 3)
    const pairing = store.addPairing()
    const { promise, release } = gate()
    store.insertGate = promise

    const first = claim('accept')
    await tick()
    onSleep = () => {
      clock = new Date(pairing.expiresAt.getTime() + 1)
      release()
    }
    expect(await claim('accept')).toMatchObject({
      status: 'linked',
      copied: 3,
    })
    await first
  })

  it('lets a takeover and a slow first accept both finish without duplicates', async () => {
    store.addLinks(NEW_DEVICE, 3)
    store.addPairing()
    const { promise, release } = gate()
    store.insertGate = promise

    const slow = claim('accept')
    await tick()
    clock = new Date(T0.getTime() + CLAIM_LEASE_MS + 1)
    const takeover = await claim('accept')
    expect(takeover).toMatchObject({ status: 'linked', copied: 3 })

    release()
    expect(await slow).toEqual(takeover)
    expect(store.linksOf(LIST_DEVICE)).toHaveLength(3)
  })
})

describe('recovering from a failed copy', () => {
  it('does not duplicate links copied before the failure', async () => {
    store.addLinks(NEW_DEVICE, 5)
    store.addPairing()
    store.failInsertAfter = 2

    await expect(claim('accept')).rejects.toThrow('connection lost')
    expect(store.linksOf(LIST_DEVICE)).toHaveLength(2)
    // Released, so a retry need not wait for the lease
    expect(must(store.pairings.get('p1')).claimedAt).toBeNull()

    expect(await claim('accept')).toMatchObject({ copied: 5 })
    expect(store.linksOf(LIST_DEVICE)).toHaveLength(5)
  })

  it('takes over a claim abandoned mid-copy once its lease runs out', async () => {
    store.addLinks(NEW_DEVICE, 3)
    // A server crashed after copying the first link
    store.addPairing({
      claimedAt: T0,
      copyPlan: [
        { sourceId: '1-2', linkId: 'copy-a' },
        { sourceId: '1-1', linkId: 'copy-b' },
        { sourceId: '1-0', linkId: 'copy-c' },
      ],
    })
    store.links.set('copy-a', {
      ...must(store.links.get('1-2')),
      id: 'copy-a',
      deviceId: LIST_DEVICE,
    })

    clock = new Date(T0.getTime() + CLAIM_LEASE_MS - 1)
    expect(await claim('accept')).toEqual({ status: 'busy' })

    clock = new Date(T0.getTime() + CLAIM_LEASE_MS + 1)
    expect(await claim('accept')).toMatchObject({ copied: 3 })
    expect(
      store
        .linksOf(LIST_DEVICE)
        .map((l) => l.id)
        .sort(),
    ).toEqual(['copy-a', 'copy-b', 'copy-c'])
  })

  it('skips a planned link deleted from the new device before the retry', async () => {
    store.addLinks(NEW_DEVICE, 3)
    store.addPairing()
    store.failInsertAfter = 0
    await expect(claim('accept')).rejects.toThrow()

    const plan = must(must(store.pairings.get('p1')).copyPlan)
    store.links.delete(plan[0].sourceId)
    expect(await claim('accept')).toMatchObject({ copied: 2 })
  })

  it('does not overfill a list that grew before the retry', async () => {
    store.addLinks(LIST_DEVICE, MAX_LINKS - 5)
    store.addLinks(NEW_DEVICE, 5)
    store.addPairing()
    store.failInsertAfter = 0
    await expect(claim('accept')).rejects.toThrow()

    store.addLinks(LIST_DEVICE, 3, 'later')
    expect(await claim('accept')).toMatchObject({ copied: 2 })
    expect(store.linksOf(LIST_DEVICE)).toHaveLength(MAX_LINKS)
  })

  it('checks the caller again on retry', async () => {
    store.addLinks(NEW_DEVICE, 3)
    store.addPairing()
    store.failInsertAfter = 0
    await expect(claim('accept')).rejects.toThrow()

    expect(await claim('accept', null)).toMatchObject({ copied: 0 })
    expect(store.linksOf(LIST_DEVICE)).toHaveLength(0)
  })
})
