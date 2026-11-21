import { describe, expect, it } from 'vite-plus/test'
import { makeJamPlaybackState } from '@/jam/__tests__/fixtures'
import { correctDrift, expectedPositionMs, NUDGE_RATE_DELTA } from '@/jam/utils/drift'

describe('drift', () => {
  it('moves a playing song on with the server clock', () => {
    const state = makeJamPlaybackState({ is_playing: true, position_ms: 1_000, updated_at_server_ms: 10_000 })

    expect(expectedPositionMs(state, 12_500)).toBe(3_500)
  })

  it('keeps a paused song where it was', () => {
    const state = makeJamPlaybackState({ is_playing: false, position_ms: 1_000, updated_at_server_ms: 10_000 })

    expect(expectedPositionMs(state, 12_500)).toBe(1_000)
  })

  it('jumps when the player is far off', () => {
    expect(correctDrift(-900, 5_000, 1)).toEqual({ kind: 'seek', positionMs: 5_000 })
  })

  it.each([
    [300, 1 - NUDGE_RATE_DELTA],
    [-300, 1 + NUDGE_RATE_DELTA],
  ])('nudges a player %i ms off to rate %f', (driftMs, rate) => {
    expect(correctDrift(driftMs, 5_000, 1)).toEqual({ kind: 'rate', rate })
  })

  it('goes back to normal speed once in sync', () => {
    expect(correctDrift(10, 5_000, 1.04)).toEqual({ kind: 'rate', rate: 1 })
  })

  it('keeps nudging until close enough, so it does not flip back and forth', () => {
    expect(correctDrift(100, 5_000, 0.96)).toEqual({ kind: 'none' })
  })
})
