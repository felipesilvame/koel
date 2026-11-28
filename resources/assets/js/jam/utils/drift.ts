import type { JamPlaybackState } from '@/jam/types'

/** How far from the Jam a device may play before it is offered to sync again. */
export const DRIFT_TOLERANCE_MS = 6_000

/** Jumping to the Jam's position interrupts the sound, so gaps up to this size are left alone. */
export const ALIGNMENT_THRESHOLD_MS = 1_000

/** How many times a device may jump to the Jam's position on its own after a song starts playing on it. */
export const MAX_AUTO_SYNCS_PER_SONG = 2

export const AUTO_SYNC_WINDOW_MS = 15_000

export const expectedPositionMs = (state: JamPlaybackState, serverNowMs: number) =>
  state.is_playing ? state.position_ms + Math.max(0, serverNowMs - state.updated_at_server_ms) : state.position_ms

/**
 * @param driftMs How far ahead (positive) or behind (negative) the local player is
 */
export const isMisaligned = (driftMs: number) => Math.abs(driftMs) > ALIGNMENT_THRESHOLD_MS

export const isOutOfSync = (driftMs: number) => Math.abs(driftMs) > DRIFT_TOLERANCE_MS

/** The server time at which the playing song would have been at its very beginning. */
const songStartedAtServerMs = ({ updated_at_server_ms, position_ms }: JamPlaybackState) =>
  updated_at_server_ms - position_ms

/** Whether someone moved the playing song to another spot, as opposed to it just playing on. */
export const hasPlaybackJumped = (previous: JamPlaybackState, next: JamPlaybackState) =>
  previous.current_song_id !== next.current_song_id ||
  isMisaligned(songStartedAtServerMs(next) - songStartedAtServerMs(previous))
