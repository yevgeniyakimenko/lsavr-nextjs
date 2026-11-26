import { describe, expect, it } from 'vitest'
import { mergePresence, type PresenceEntry } from './listPresence'

const key = (s: string) => s
const idle = (...items: string[]): PresenceEntry<string>[] =>
  items.map((item) => ({ item, phase: 'idle' }))

describe('mergePresence', () => {
  it('keeps unchanged items idle', () => {
    expect(mergePresence(idle('a', 'b'), ['a', 'b'], key)).toEqual(
      idle('a', 'b'),
    )
  })

  it('marks prepended items as entering', () => {
    expect(mergePresence(idle('a', 'b'), ['c', 'a', 'b'], key)).toEqual([
      { item: 'c', phase: 'entering' },
      ...idle('a', 'b'),
    ])
  })

  it('keeps removed items in place as exiting', () => {
    expect(mergePresence(idle('a', 'b', 'c'), ['a', 'c'], key)).toEqual([
      { item: 'a', phase: 'idle' },
      { item: 'b', phase: 'exiting' },
      { item: 'c', phase: 'idle' },
    ])
  })

  it('keeps a removed first item at the start', () => {
    expect(mergePresence(idle('a', 'b'), ['b'], key)).toEqual([
      { item: 'a', phase: 'exiting' },
      { item: 'b', phase: 'idle' },
    ])
  })

  it('keeps consecutive exiting items in order', () => {
    const prev: PresenceEntry<string>[] = [
      { item: 'a', phase: 'idle' },
      { item: 'b', phase: 'exiting' },
      { item: 'c', phase: 'idle' },
      { item: 'd', phase: 'idle' },
    ]
    expect(mergePresence(prev, ['a', 'd'], key)).toEqual([
      { item: 'a', phase: 'idle' },
      { item: 'b', phase: 'exiting' },
      { item: 'c', phase: 'exiting' },
      { item: 'd', phase: 'idle' },
    ])
  })

  it('brings back an exiting item that reappears as entering', () => {
    const prev: PresenceEntry<string>[] = [
      { item: 'a', phase: 'exiting' },
      { item: 'b', phase: 'idle' },
    ]
    expect(mergePresence(prev, ['a', 'b'], key)).toEqual([
      { item: 'a', phase: 'entering' },
      { item: 'b', phase: 'idle' },
    ])
  })

  it('uses the latest version of updated items', () => {
    type Item = { id: string; text: string }
    const prev: PresenceEntry<Item>[] = [
      { item: { id: '1', text: 'old' }, phase: 'idle' },
    ]
    expect(
      mergePresence(prev, [{ id: '1', text: 'new' }], (i) => i.id),
    ).toEqual([{ item: { id: '1', text: 'new' }, phase: 'idle' }])
  })
})
