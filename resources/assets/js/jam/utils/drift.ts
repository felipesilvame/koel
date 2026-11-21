import type { JamPlaybackState } from '@/jam/types'

/** Past this, a nudge would take too long to catch up, so the player jumps straight to the right spot. */
export const SEEK_THRESHOLD_MS = 800

/** Past this, the player is nudged by playing slightly faster or slower, which no one hears. */
export const NUDGE_THRESHOLD_MS = 150

/** A nudge stops once the player is this close, so it doesn't flip between faster and slower. */
export const IN_SYNC_THRESHOLD_MS = 40

export const NUDGE_RATE_DELTA = 0.04

export type DriftCorrection = { kind: 'seek'; positionMs: number } | { kind: 'rate'; rate: number } | { kind: 'none' }

export const expectedPositionMs = (state: JamPlaybackState, serverNowMs: number) =>
  state.is_playing ? state.position_ms + Math.max(0, serverNowMs - state.updated_at_server_ms) : state.position_ms

/**
 * @param driftMs How far ahead (positive) or behind (negative) the local player is
 */
export const correctDrift = (driftMs: number, expectedMs: number, currentRate: number): DriftCorrection => {
  const distanceMs = Math.abs(driftMs)

  if (distanceMs > SEEK_THRESHOLD_MS) {
    return { kind: 'seek', positionMs: expectedMs }
  }

  if (distanceMs > NUDGE_THRESHOLD_MS) {
    return { kind: 'rate', rate: driftMs > 0 ? 1 - NUDGE_RATE_DELTA : 1 + NUDGE_RATE_DELTA }
  }

  if (distanceMs < IN_SYNC_THRESHOLD_MS && currentRate !== 1) {
    return { kind: 'rate', rate: 1 }
  }

  return { kind: 'none' }
}
