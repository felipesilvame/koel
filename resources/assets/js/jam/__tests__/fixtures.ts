import type { AnonymousGuest, JamParticipant, JamPlaybackState, JamSession } from '@/jam/types'

export const makeJamParticipant = (overrides: Partial<JamParticipant> = {}): JamParticipant => ({
  id: crypto.randomUUID(),
  name: 'Ana',
  avatar: 'https://example.com/ana.webp',
  role: 'guest',
  ...overrides,
})

export const makeJamSession = (overrides: Partial<JamSession> = {}): JamSession => ({
  type: 'jam-sessions',
  id: crypto.randomUUID(),
  code: 'ABC234',
  name: 'Friday Jam',
  host_id: crypto.randomUUID(),
  allow_guest_queue: true,
  allow_guest_control: false,
  allow_anonymous_guests: true,
  participants: [],
  created_at: '2026-11-21T00:00:00Z',
  ...overrides,
})

export const makeJamPlaybackState = (overrides: Partial<JamPlaybackState> = {}): JamPlaybackState => ({
  current_song_id: null,
  is_playing: false,
  position_ms: 0,
  updated_at_server_ms: 0,
  version: 1,
  server_time_ms: 0,
  ...overrides,
})

export const makeAnonymousGuest = (overrides: Partial<AnonymousGuest> = {}): AnonymousGuest => ({
  type: 'jam-anonymous-guests',
  id: crypto.randomUUID(),
  name: 'Bea',
  avatar: 'https://example.com/bea.webp',
  session_id: crypto.randomUUID(),
  ...overrides,
})
