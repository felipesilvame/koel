import { describe, expect, it } from 'vite-plus/test'
import { makeJamPlaybackState } from '@/jam/__tests__/fixtures'
import {
  ALIGNMENT_THRESHOLD_MS,
  DRIFT_TOLERANCE_MS,
  expectedPositionMs,
  hasPlaybackJumped,
  isMisaligned,
  isOutOfSync,
} from '@/jam/utils/drift'

describe('drift', () => {
  it('moves a playing song on with the server clock', () => {
    const state = makeJamPlaybackState({ is_playing: true, position_ms: 1_000, updated_at_server_ms: 10_000 })

    expect(expectedPositionMs(state, 12_500)).toBe(3_500)
  })

  it('keeps a paused song where it was', () => {
    const state = makeJamPlaybackState({ is_playing: false, position_ms: 1_000, updated_at_server_ms: 10_000 })

    expect(expectedPositionMs(state, 12_500)).toBe(1_000)
  })

  it.each([ALIGNMENT_THRESHOLD_MS + 1, -ALIGNMENT_THRESHOLD_MS - 1])('finds a player %i ms off misaligned', driftMs => {
    expect(isMisaligned(driftMs)).toBe(true)
    expect(isOutOfSync(driftMs)).toBe(false)
  })

  it.each([DRIFT_TOLERANCE_MS + 1, -DRIFT_TOLERANCE_MS - 1])('finds a player %i ms off out of sync', driftMs => {
    expect(isOutOfSync(driftMs)).toBe(true)
  })

  const playing = makeJamPlaybackState({
    current_song_id: 'song',
    is_playing: true,
    position_ms: 1_000,
    updated_at_server_ms: 10_000,
  })

  it('sees no jump in a song that just played on', () => {
    const later = { ...playing, position_ms: 6_000, updated_at_server_ms: 15_000 }

    expect(hasPlaybackJumped(playing, later)).toBe(false)
  })

  it.each([
    ['moved to another spot', { position_ms: 4_000 }],
    ['replaced by another', { current_song_id: 'other-song' }],
  ])('sees a jump when the song is %s', (_, change) => {
    expect(hasPlaybackJumped(playing, { ...playing, ...change })).toBe(true)
  })
})
